import React, { useState, useEffect } from "react";
import {
  Box,
  Container,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Link,
  Grid,
  Divider,
  IconButton,
  InputAdornment,
  CircularProgress,
  Alert,
} from "@mui/material";
import { Visibility, VisibilityOff, ArrowBack } from "@mui/icons-material";
import { useForm } from "react-hook-form";
import { useNavigate, Link as RouterLink, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "../contexts/AuthContext";

const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, loading, error } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

<<<<<<< HEAD
  // Get the redirect path from location state, default to null
  const from = location.state?.from || null;

  const { register, handleSubmit, formState: { errors } } = useForm();
=======
  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
  } = useForm();

  // Check for registration success message
  useEffect(() => {
    if (location.state?.message) {
      setSuccessMessage(location.state.message);
      // Pre-fill email if provided
      if (location.state.email) {
        setValue("email", location.state.email);
      }
      // Clear the state to prevent showing message on refresh
      window.history.replaceState({}, document.title);
    }
  }, [location, setValue]);
>>>>>>> b3e8a9f7eb8b048de0ec63910203fbe58765f7e2

  const onSubmit = async (data) => {
    setLoginError("");
    const result = await login(data.email, data.password);

    if (result.success) {
      // Navigate to the intended page or let AuthContext handle it
      if (from) {
        navigate(from, { replace: true });
      }
      // Otherwise, navigation will be handled by the AuthContext and App component
    } else {
      setLoginError(result.error);
    }
  };

  const handleTogglePassword = () => {
    setShowPassword(!showPassword);
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        background: "linear-gradient(135deg, #1a1a1a 0%, #333333 100%)",
        display: "flex",
        alignItems: "center",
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
          {/* Back to home button */}
          <Box mb={3}>
            <Button
              startIcon={<ArrowBack />}
              onClick={() => navigate("/")}
              sx={{
                color: "white",
                "&:hover": {
                  backgroundColor: "rgba(255,255,255,0.1)",
                },
              }}
            >
              Back to Home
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
              {/* Logo and Title */}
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
                  Welcome Back
                </Typography>
                <Typography variant="body1" color="text.secondary">
                  Sign in to access your garage management dashboard
                </Typography>
              </Box>

              {/* Success Alert (from registration) */}
              {successMessage && (
                <Alert severity="success" sx={{ mb: 3 }}>
                  {successMessage}
                </Alert>
              )}

              {/* Error Alert */}
              {(error || loginError) && (
                <Alert severity="error" sx={{ mb: 3 }}>
                  {error || loginError}
                </Alert>
              )}

              {/* Login Form */}
              <form onSubmit={handleSubmit(onSubmit)}>
                <Grid container spacing={3}>
                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      label="Email Address"
                      type="email"
                      {...register("email", {
                        required: "Email is required",
                        pattern: {
                          value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                          message: "Invalid email address",
                        },
                      })}
                      error={!!errors.email}
                      helperText={errors.email?.message}
                      sx={{
                        "& .MuiOutlinedInput-root": {
                          borderRadius: 2,
                        },
                      }}
                    />
                  </Grid>

                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      label="Password"
                      type={showPassword ? "text" : "password"}
                      {...register("password", {
                        required: "Password is required",
                        minLength: {
                          value: 6,
                          message: "Password must be at least 6 characters",
                        },
                      })}
                      error={!!errors.password}
                      helperText={errors.password?.message}
                      InputProps={{
                        endAdornment: (
                          <InputAdornment position="end">
                            <IconButton
                              onClick={handleTogglePassword}
                              edge="end"
                            >
                              {showPassword ? (
                                <VisibilityOff />
                              ) : (
                                <Visibility />
                              )}
                            </IconButton>
                          </InputAdornment>
                        ),
                      }}
                      sx={{
                        "& .MuiOutlinedInput-root": {
                          borderRadius: 2,
                        },
                      }}
                    />
                  </Grid>

                  {/* Forgot Password Link */}
                  <Grid item xs={12} sx={{ textAlign: "right", mt: -1, mb: 1 }}>
                    <Link
                      component={RouterLink}
                      to="/forgot-password"
                      variant="body2"
                      sx={{
                        color: "primary.main",
                        textDecoration: "none",
                        fontSize: "0.875rem",
                        "&:hover": {
                          textDecoration: "underline",
                        },
                      }}
                    >
                      Forgot your password?
                    </Link>
                  </Grid>

                  <Grid item xs={12}>
                    <Button
                      type="submit"
                      fullWidth
                      variant="contained"
                      size="large"
                      disabled={loading}
                      sx={{
                        py: 1.5,
                        borderRadius: 2,
                        background:
                          "linear-gradient(135deg, #1a1a1a 0%, #333333 100%)",
                        fontSize: "1rem",
                        fontWeight: 600,
                        "&:hover": {
                          background:
                            "linear-gradient(135deg, #333333 0%, #1a1a1a 100%)",
                        },
                      }}
                    >
                      {loading ? (
                        <CircularProgress size={24} color="inherit" />
                      ) : (
                        "Sign In"
                      )}
                    </Button>
                  </Grid>
                </Grid>
              </form>

              <Divider sx={{ my: 3 }}>
                <Typography variant="body2" color="text.secondary">
                  New to Millanium Werksatt?
                </Typography>
              </Divider>

              {/* Register Link */}
              <Box textAlign="center">
                <Button
                  onClick={() => navigate('/register', { state: { from } })}
                  variant="outlined"
                  size="large"
                  fullWidth
                  sx={{
                    py: 1.5,
                    borderRadius: 2,
                    borderColor: "primary.main",
                    color: "primary.main",
                    fontSize: "1rem",
                    fontWeight: 600,
                    "&:hover": {
                      backgroundColor: "rgba(26,26,26,0.05)",
                      borderColor: "primary.dark",
                    },
                  }}
                >
                  Create New Account
                </Button>
              </Box>
            </CardContent>
          </Card>
        </motion.div>
      </Container>
    </Box>
  );
};

export default LoginPage;
