import React, { useState, useEffect } from "react";
import {
  Box,
  Container,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Alert,
  CircularProgress,
  LinearProgress,
  IconButton,
  InputAdornment,
} from "@mui/material";
import {
  Lock,
  Visibility,
  VisibilityOff,
  ArrowBack,
  CheckCircle,
  Security,
} from "@mui/icons-material";
import { useForm } from "react-hook-form";
import { Link as RouterLink, useParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import axios from "axios";
import { authAPI } from "../services/api";
import { useAuth } from "../contexts/AuthContext";

const ResetPasswordPage = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState(null);
  const [validatingToken, setValidatingToken] = useState(true);
  const [tokenValid, setTokenValid] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch: watchForm,
  } = useForm();
  const watchPassword = watchForm("password");

  // Validate token on component mount
  useEffect(() => {
    const validateToken = async () => {
      try {
        // For now, we'll just set it as valid since we don't have a token validation endpoint
        // In a real implementation, you would call an endpoint to validate the token
        setTokenValid(true);
      } catch (err) {
        setTokenValid(false);
        setError("Invalid or expired reset token");
      } finally {
        setValidatingToken(false);
      }
    };

    if (token) {
      validateToken();
    } else {
      setTokenValid(false);
      setValidatingToken(false);
    }
  }, [token]);

  // Check password strength
  useEffect(() => {
    const checkPasswordStrength = async () => {
      if (watchPassword && watchPassword.length > 0) {
        try {
          const response = await axios.post("/api/auth/validate-password", {
            password: watchPassword,
          });
          // Ensure we have valid data structure with strength property
          if (response.data && typeof response.data === "object") {
            setPasswordStrength({
              isValid: response.data.isValid || false,
              errors: response.data.errors || [],
              strength: response.data.strength || "weak",
            });
          } else {
            setPasswordStrength(null);
          }
        } catch (err) {
          // Handle validation error - set default weak strength
          console.error("Password validation error:", err);
          setPasswordStrength({
            isValid: false,
            errors: ["Unable to validate password strength"],
            strength: "weak",
          });
        }
      } else {
        setPasswordStrength(null);
      }
    };

    const timeoutId = setTimeout(checkPasswordStrength, 300);
    return () => clearTimeout(timeoutId);
  }, [watchPassword]);

  const onSubmit = async (data) => {
    if (data.password !== data.confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await authAPI.resetPassword(token, data.password);

      if (response.data.success) {
        setSuccess(true);

        // Logout user to clear any existing session
        // This ensures they must login with the new password
        logout();

        setTimeout(() => {
          navigate("/login");
        }, 3000);
      } else {
        setError(response.data.message || "Failed to reset password");
      }
    } catch (err) {
      const message = err.response?.data?.message || "Failed to reset password";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const getPasswordStrengthColor = (strength) => {
    switch (strength) {
      case "weak":
        return "error";
      case "medium":
        return "warning";
      case "strong":
        return "success";
      default:
        return "primary";
    }
  };

  const getPasswordStrengthValue = (strength) => {
    switch (strength) {
      case "weak":
        return 25;
      case "medium":
        return 50;
      case "strong":
        return 100;
      default:
        return 0;
    }
  };

  if (validatingToken) {
    return (
      <Box
        sx={{
          minHeight: "100vh",
          background: "linear-gradient(135deg, #1a1a1a 0%, #333333 100%)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <CircularProgress size={60} sx={{ color: "#ff6b35" }} />
      </Box>
    );
  }

  if (!tokenValid) {
    return (
      <Box
        sx={{
          minHeight: "100vh",
          background: "linear-gradient(135deg, #1a1a1a 0%, #333333 100%)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          py: 3,
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Background decoration */}
        <Box
          sx={{
            position: "absolute",
            top: -100,
            right: -100,
            width: 300,
            height: 300,
            borderRadius: "50%",
            background: "linear-gradient(135deg, #ff6b35 0%, #ff8a65 100%)",
            opacity: 0.1,
          }}
        />

        <Container maxWidth="sm">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <Card
              sx={{
                borderRadius: 3,
                boxShadow: "0 10px 40px rgba(0,0,0,0.3)",
                border: "1px solid rgba(255,255,255,0.1)",
                backgroundColor: "rgba(255,255,255,0.95)",
                backdropFilter: "blur(10px)",
              }}
            >
              <CardContent sx={{ p: 6, textAlign: "center" }}>
                <Security sx={{ fontSize: 80, color: "error.main", mb: 2 }} />
                <Typography variant="h4" fontWeight={700} gutterBottom>
                  Invalid Reset Link
                </Typography>
                <Typography variant="body1" color="text.secondary" mb={3}>
                  This password reset link is invalid or has expired. Please
                  request a new one.
                </Typography>
                <Button
                  component={RouterLink}
                  to="/forgot-password"
                  variant="contained"
                  size="large"
                  sx={{
                    borderRadius: 2,
                    textTransform: "none",
                    fontWeight: 600,
                    px: 4,
                    py: 1.5,
                    background:
                      "linear-gradient(135deg, #1a1a1a 0%, #333333 100%)",
                    "&:hover": {
                      background:
                        "linear-gradient(135deg, #333333 0%, #1a1a1a 100%)",
                    },
                  }}
                >
                  Request New Reset Link
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        </Container>
      </Box>
    );
  }

  if (success) {
    return (
      <Box
        sx={{
          minHeight: "100vh",
          background: "linear-gradient(135deg, #1a1a1a 0%, #333333 100%)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          py: 3,
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Background decoration */}
        <Box
          sx={{
            position: "absolute",
            bottom: -150,
            left: -150,
            width: 400,
            height: 400,
            borderRadius: "50%",
            background: "linear-gradient(135deg, #ff6b35 0%, #ff8a65 100%)",
            opacity: 0.05,
          }}
        />

        <Container maxWidth="sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6 }}
          >
            <Card
              sx={{
                borderRadius: 3,
                boxShadow: "0 10px 40px rgba(0,0,0,0.3)",
                border: "1px solid rgba(255,255,255,0.1)",
                backgroundColor: "rgba(255,255,255,0.95)",
                backdropFilter: "blur(10px)",
              }}
            >
              <CardContent sx={{ p: 6, textAlign: "center" }}>
                <CheckCircle
                  sx={{ fontSize: 80, color: "success.main", mb: 2 }}
                />
                <Typography variant="h4" fontWeight={700} gutterBottom>
                  Password Reset Successful!
                </Typography>
                <Typography variant="body1" color="text.secondary" mb={3}>
                  Your password has been successfully updated. You can now log
                  in with your new password.
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Redirecting to login page in a few seconds...
                </Typography>
              </CardContent>
            </Card>
          </motion.div>
        </Container>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        minHeight: "100vh",
        background: "linear-gradient(135deg, #1a1a1a 0%, #333333 100%)",
        display: "flex",
        alignItems: "center",
        py: 4,
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Background decoration */}
      <Box
        sx={{
          position: "absolute",
          top: -100,
          right: -100,
          width: 300,
          height: 300,
          borderRadius: "50%",
          background: "linear-gradient(135deg, #ff6b35 0%, #ff8a65 100%)",
          opacity: 0.1,
        }}
      />
      <Box
        sx={{
          position: "absolute",
          bottom: -150,
          left: -150,
          width: 400,
          height: 400,
          borderRadius: "50%",
          background: "linear-gradient(135deg, #ff6b35 0%, #ff8a65 100%)",
          opacity: 0.05,
        }}
      />

      <Container maxWidth="sm">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          {/* Back to Login button */}
          <Box mb={3}>
            <Button
              component={RouterLink}
              to="/login"
              startIcon={<ArrowBack />}
              sx={{
                color: "white",
                "&:hover": {
                  backgroundColor: "rgba(255,255,255,0.1)",
                },
              }}
            >
              Back to Login
            </Button>
          </Box>

          <Card
            sx={{
              borderRadius: 3,
              boxShadow: "0 10px 40px rgba(0,0,0,0.3)",
              border: "1px solid rgba(255,255,255,0.1)",
              backgroundColor: "rgba(255,255,255,0.95)",
              backdropFilter: "blur(10px)",
            }}
          >
            <CardContent sx={{ p: 4 }}>
              {/* Header */}
              <Box textAlign="center" mb={4}>
                <Box
                  display="flex"
                  justifyContent="center"
                  alignItems="center"
                  mb={2}
                >
                  <Box
                    component="img"
                    src="/assets/logo1.png"
                    alt="Millanium Werkstatt"
                    sx={{
                      height: 50,
                      width: "auto",
                      mb: 1,
                    }}
                  />
                </Box>
                <Typography variant="h4" fontWeight={700} gutterBottom>
                  Reset Password
                </Typography>
                <Typography variant="body1" color="text.secondary">
                  Please enter your new password below
                </Typography>
              </Box>

              {/* Error Alert */}
              {error && (
                <Alert severity="error" sx={{ mb: 3 }}>
                  {error}
                </Alert>
              )}

              {/* Form */}
              <Box component="form" onSubmit={handleSubmit(onSubmit)}>
                <Typography
                  variant="h6"
                  fontWeight={600}
                  mb={3}
                  color="text.primary"
                >
                  Security Information
                </Typography>
                {/* New Password */}
                <TextField
                  fullWidth
                  label="New Password"
                  type={showPassword ? "text" : "password"}
                  variant="outlined"
                  margin="normal"
                  {...register("password", {
                    required: "Password is required",
                    minLength: {
                      value: 8,
                      message: "Password must be at least 8 characters",
                    },
                  })}
                  error={!!errors.password}
                  helperText={errors.password?.message}
                  InputProps={{
                    startAdornment: (
                      <Lock sx={{ color: "text.secondary", mr: 1 }} />
                    ),
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          onClick={() => setShowPassword(!showPassword)}
                          edge="end"
                        >
                          {showPassword ? <VisibilityOff /> : <Visibility />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                  sx={{
                    mb: 1,
                    "& .MuiOutlinedInput-root": {
                      borderRadius: 2,
                    },
                  }}
                />

                {/* Password Strength Indicator */}
                {watchPassword && watchPassword.length > 0 && (
                  <Box sx={{ mb: 2, mt: 1 }}>
                    <Box
                      display="flex"
                      justifyContent="space-between"
                      alignItems="center"
                      mb={1}
                    >
                      <Typography
                        variant="body2"
                        color="text.secondary"
                        fontWeight={500}
                      >
                        Password Strength:
                      </Typography>
                      <Typography
                        variant="body2"
                        sx={{
                          color: passwordStrength
                            ? `${getPasswordStrengthColor(
                                passwordStrength.strength
                              )}.main`
                            : "text.disabled",
                          fontWeight: 700,
                          textTransform: "uppercase",
                          letterSpacing: "0.5px",
                        }}
                      >
                        {passwordStrength &&
                        passwordStrength.strength &&
                        typeof passwordStrength.strength === "string"
                          ? passwordStrength.strength.toUpperCase()
                          : "CHECKING..."}
                      </Typography>
                    </Box>
                    <LinearProgress
                      variant="determinate"
                      value={
                        passwordStrength
                          ? getPasswordStrengthValue(passwordStrength.strength)
                          : 0
                      }
                      color={
                        passwordStrength
                          ? getPasswordStrengthColor(passwordStrength.strength)
                          : "primary"
                      }
                      sx={{
                        height: 8,
                        borderRadius: 4,
                        backgroundColor: "rgba(0, 0, 0, 0.08)",
                        "& .MuiLinearProgress-bar": {
                          borderRadius: 4,
                          transition:
                            "transform 0.4s ease, background-color 0.3s ease",
                        },
                      }}
                    />
                    {passwordStrength &&
                      passwordStrength.errors &&
                      passwordStrength.errors.length > 0 && (
                        <Alert
                          severity="warning"
                          sx={{
                            mt: 1.5,
                            py: 0.5,
                            "& .MuiAlert-message": {
                              width: "100%",
                            },
                          }}
                        >
                          <Typography
                            variant="caption"
                            sx={{ fontSize: "0.75rem" }}
                          >
                            {passwordStrength.errors.join(". ")}
                          </Typography>
                        </Alert>
                      )}
                  </Box>
                )}

                {/* Confirm Password */}
                <TextField
                  fullWidth
                  label="Confirm New Password"
                  type={showConfirmPassword ? "text" : "password"}
                  variant="outlined"
                  margin="normal"
                  {...register("confirmPassword", {
                    required: "Please confirm your password",
                  })}
                  error={!!errors.confirmPassword}
                  helperText={errors.confirmPassword?.message}
                  InputProps={{
                    startAdornment: (
                      <Lock sx={{ color: "text.secondary", mr: 1 }} />
                    ),
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          onClick={() =>
                            setShowConfirmPassword(!showConfirmPassword)
                          }
                          edge="end"
                        >
                          {showConfirmPassword ? (
                            <VisibilityOff />
                          ) : (
                            <Visibility />
                          )}
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                  sx={{
                    mb: 3,
                    "& .MuiOutlinedInput-root": {
                      borderRadius: 2,
                    },
                  }}
                />

                <Button
                  type="submit"
                  fullWidth
                  variant="contained"
                  size="large"
                  disabled={
                    loading || (passwordStrength && !passwordStrength.isValid)
                  }
                  startIcon={
                    loading ? (
                      <CircularProgress size={20} color="inherit" />
                    ) : (
                      <Lock />
                    )
                  }
                  sx={{
                    py: 1.5,
                    borderRadius: 2,
                    textTransform: "none",
                    fontWeight: 600,
                    fontSize: "1rem",
                    background:
                      "linear-gradient(135deg, #1a1a1a 0%, #333333 100%)",
                    mb: 3,
                    "&:hover": {
                      background:
                        "linear-gradient(135deg, #333333 0%, #1a1a1a 100%)",
                    },
                  }}
                >
                  {loading ? "Resetting Password..." : "Reset Password"}
                </Button>
              </Box>

              {/* Password Requirements */}
              <Box sx={{ mt: 3 }}>
                <Alert severity="info" sx={{ borderRadius: 2 }}>
                  <Typography variant="subtitle2" fontWeight={600} mb={1}>
                    Password Requirements:
                  </Typography>
                  <Typography
                    variant="caption"
                    component="div"
                    color="text.secondary"
                  >
                    • At least 8 characters long
                    <br />
                    • Include uppercase and lowercase letters
                    <br />
                    • Include at least one number
                    <br />
                    • Include at least one special character (!@#$%^&*)
                    <br />
                    • Cannot contain common words (password, admin, etc.)
                    <br />• Cannot contain personal information
                  </Typography>
                </Alert>
              </Box>

              {/* Additional Help */}
              <Box textAlign="center" mt={3}>
                <Typography variant="body2" color="text.secondary">
                  Need help? Contact{" "}
                  <Typography
                    component="span"
                    color="primary.main"
                    fontWeight={600}
                  >
                    support@millanium-werkstatt.com
                  </Typography>
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </motion.div>
      </Container>
    </Box>
  );
};

export default ResetPasswordPage;
