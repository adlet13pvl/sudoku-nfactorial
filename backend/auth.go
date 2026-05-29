package base

import (
	"encoding/json"
	"errors"
	"net/mail"
	"strings"

	"github.com/gofiber/fiber/v3"
	"golang.org/x/crypto/bcrypt"
)

type registerRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
	Name     string `json:"name"`
	City     string `json:"city"`
}

type loginRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

type authResponse struct {
	Token string         `json:"token"`
	User  publicUserView `json:"user"`
}

type publicUserView struct {
	Email    string         `json:"email"`
	Name     string         `json:"name"`
	City     string         `json:"city"`
	Progress SudokuProgress `json:"progress"`
}

func toPublic(u *SudokuUser) publicUserView {
	p := u.Progress
	if p.BestTimeSec == nil {
		p.BestTimeSec = map[string]int{}
	}
	if p.History == nil {
		p.History = []SudokuHistoryEntry{}
	}
	return publicUserView{
		Email:    u.Email,
		Name:     u.Name,
		City:     u.City,
		Progress: p,
	}
}

func (h *Base) Register(c fiber.Ctx) error {
	var req registerRequest
	if err := json.Unmarshal(c.Body(), &req); err != nil {
		return fiber.NewError(fiber.StatusBadRequest, "invalid JSON")
	}
	req.Email = strings.ToLower(strings.TrimSpace(req.Email))
	req.Name = strings.TrimSpace(req.Name)
	req.City = strings.TrimSpace(req.City)

	if _, err := mail.ParseAddress(req.Email); err != nil {
		return fiber.NewError(fiber.StatusBadRequest, "invalid email")
	}
	if len(req.Password) < 6 {
		return fiber.NewError(fiber.StatusBadRequest, "password must be at least 6 characters")
	}
	if req.Name == "" {
		req.Name = strings.SplitN(req.Email, "@", 2)[0]
	}
	if req.City == "" {
		req.City = "Алматы"
	}

	hash, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "hash error")
	}

	u, token, err := h.store.Register(req.Email, req.Name, req.City, string(hash))
	if err != nil {
		if errors.Is(err, ErrUserExists) {
			return fiber.NewError(fiber.StatusConflict, "user already exists")
		}
		return fiber.NewError(fiber.StatusInternalServerError, err.Error())
	}
	return c.JSON(authResponse{Token: token, User: toPublic(u)})
}

func (h *Base) Login(c fiber.Ctx) error {
	var req loginRequest
	if err := json.Unmarshal(c.Body(), &req); err != nil {
		return fiber.NewError(fiber.StatusBadRequest, "invalid JSON")
	}
	req.Email = strings.ToLower(strings.TrimSpace(req.Email))

	u, token, err := h.store.Login(req.Email, func(hash string) bool {
		return bcrypt.CompareHashAndPassword([]byte(hash), []byte(req.Password)) == nil
	})
	if err != nil {
		if errors.Is(err, ErrUserNotFound) || errors.Is(err, ErrInvalidPassword) {
			return fiber.NewError(fiber.StatusUnauthorized, "invalid email or password")
		}
		return fiber.NewError(fiber.StatusInternalServerError, err.Error())
	}
	return c.JSON(authResponse{Token: token, User: toPublic(u)})
}

func (h *Base) Logout(c fiber.Ctx) error {
	tok := bearerToken(c)
	if tok != "" {
		h.store.Logout(tok)
	}
	return c.SendStatus(fiber.StatusNoContent)
}

func (h *Base) Me(c fiber.Ctx) error {
	u, err := h.requireUser(c)
	if err != nil {
		return err
	}
	return c.JSON(toPublic(u))
}

type saveProgressRequest struct {
	Progress SudokuProgress `json:"progress"`
}

func (h *Base) SaveProgress(c fiber.Ctx) error {
	tok := bearerToken(c)
	if tok == "" {
		return fiber.NewError(fiber.StatusUnauthorized, "missing token")
	}
	var req saveProgressRequest
	if err := json.Unmarshal(c.Body(), &req); err != nil {
		return fiber.NewError(fiber.StatusBadRequest, "invalid JSON")
	}
	u, err := h.store.SaveProgress(tok, req.Progress)
	if err != nil {
		if errors.Is(err, ErrInvalidSession) {
			return fiber.NewError(fiber.StatusUnauthorized, "invalid session")
		}
		return fiber.NewError(fiber.StatusInternalServerError, err.Error())
	}
	return c.JSON(toPublic(u))
}

type updateProfileRequest struct {
	Name string `json:"name"`
	City string `json:"city"`
}

func (h *Base) UpdateProfile(c fiber.Ctx) error {
	tok := bearerToken(c)
	if tok == "" {
		return fiber.NewError(fiber.StatusUnauthorized, "missing token")
	}
	var req updateProfileRequest
	if err := json.Unmarshal(c.Body(), &req); err != nil {
		return fiber.NewError(fiber.StatusBadRequest, "invalid JSON")
	}
	u, err := h.store.UpdateProfile(tok, strings.TrimSpace(req.Name), strings.TrimSpace(req.City))
	if err != nil {
		if errors.Is(err, ErrInvalidSession) {
			return fiber.NewError(fiber.StatusUnauthorized, "invalid session")
		}
		return fiber.NewError(fiber.StatusInternalServerError, err.Error())
	}
	return c.JSON(toPublic(u))
}

func (h *Base) Leaderboard(c fiber.Ctx) error {
	top := h.store.LeaderboardTop(50)
	return c.JSON(fiber.Map{"entries": top})
}

func bearerToken(c fiber.Ctx) string {
	h := c.Get("Authorization")
	if h == "" {
		return ""
	}
	parts := strings.SplitN(h, " ", 2)
	if len(parts) != 2 || !strings.EqualFold(parts[0], "Bearer") {
		return ""
	}
	return strings.TrimSpace(parts[1])
}

func (h *Base) requireUser(c fiber.Ctx) (*SudokuUser, error) {
	tok := bearerToken(c)
	if tok == "" {
		return nil, fiber.NewError(fiber.StatusUnauthorized, "missing token")
	}
	u, err := h.store.UserByToken(tok)
	if err != nil {
		return nil, fiber.NewError(fiber.StatusUnauthorized, "invalid session")
	}
	return u, nil
}
