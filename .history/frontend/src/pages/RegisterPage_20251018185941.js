import React, { useState } from "react";
import {
  Box,
  Container,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Grid,
  Divider,
  IconButton,
  InputAdornment,
  CircularProgress,
  Alert,
  FormControlLabel,
  Checkbox,
} from "@mui/material";
import {
  Visibility,
  VisibilityOff,
  DirectionsCar,
  ArrowBack,
  Person,
  Email,
  Phone,
  Lock,
} from "@mui/icons-material";
import { useForm } from "react-hook-form";
import { useNavigate, Link as RouterLink } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "../contexts/AuthContext";

const RegisterPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { register: registerUser, loading, error } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [registerError, setRegisterError] = useState("");

<<<<<<< HEAD
  // Get the redirect path from location state, default to null
  const from = location.state?.from || null;

  const { register, handleSubmit, formState: { errors }, watch } = useForm();
  const password = watch('password');
=======
  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
  } = useForm();
  const password = watch("password");
>>>>>>> b3e8a9f7eb8b048de0ec63910203fbe58765f7e2

  const onSubmit = async (data) => {
    setRegisterError("");

    if (data.password !== data.confirmPassword) {
      setRegisterError("Passwords do not match");
      return;
    }

    const userData = {
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      password: data.password,
      phone: data.phone,
    };

    const result = await registerUser(userData);

    if (result.success) {
<<<<<<< HEAD
      // Navigate to the intended page or let AuthContext handle it
      if (from) {
        navigate(from, { replace: true });
      }
      // Otherwise, navigation will be handled by the AuthContext and App component
=======
      // Redirect to login page after successful registration
      navigate("/login", {
        state: {
          message:
            "Registration successful! Please log in with your credentials.",
          email: data.email,
        },
      });
>>>>>>> b3e8a9f7eb8b048de0ec63910203fbe58765f7e2
    } else {
      setRegisterError(result.error);
    }
  };

  const handleTogglePassword = () => {
    setShowPassword(!showPassword);
  };

  const handleToggleConfirmPassword = () => {
    setShowConfirmPassword(!showConfirmPassword);
  };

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

      <Container maxWidth="md">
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
                  Create Account
                </Typography>
                <Typography variant="body1" color="text.secondary">
                  Join Millanium Werkstatt for professional automotive service
                </Typography>
              </Box>

              {/* Error Alert */}
              {(error || registerError) && (
                <Alert severity="error" sx={{ mb: 3 }}>
                  {error || registerError}
                </Alert>
              )}

              {/* Registration Form */}
              <form onSubmit={handleSubmit(onSubmit)}>
                <Grid container spacing={3}>
                  {/* Personal Information */}
                  <Grid item xs={12}>
                    <Typography
                      variant="h6"
                      fontWeight={600}
                      mb={2}
                      color="text.primary"
                    >
                      Personal Information
                    </Typography>
                  </Grid>

                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="First Name"
                      {...register("firstName", {
                        required: "First name is required",
                        minLength: {
                          value: 2,
                          message: "First name must be at least 2 characters",
                        },
                        maxLength: {
                          value: 50,
                          message: "First name cannot exceed 50 characters",
                        },
                        pattern: {
                          value: /^[A-Za-z\s]+$/,
                          message:
                            "First name can only contain letters and spaces",
                        },
                        validate: {
                          noOnlySpaces: (value) =>
                            value.trim().length > 0 ||
                            "First name cannot be only spaces",
                        },
                      })}
                      error={!!errors.firstName}
                      helperText={errors.firstName?.message}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <Person color="action" />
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

                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="Last Name"
                      {...register("lastName", {
                        required: "Last name is required",
                        minLength: {
                          value: 2,
                          message: "Last name must be at least 2 characters",
                        },
                        maxLength: {
                          value: 50,
                          message: "Last name cannot exceed 50 characters",
                        },
                        pattern: {
                          value: /^[A-Za-z\s]+$/,
                          message:
                            "Last name can only contain letters and spaces",
                        },
                        validate: {
                          noOnlySpaces: (value) =>
                            value.trim().length > 0 ||
                            "Last name cannot be only spaces",
                        },
                      })}
                      error={!!errors.lastName}
                      helperText={errors.lastName?.message}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <Person color="action" />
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

                  {/* Contact Information */}
                  <Grid item xs={12}>
                    <Divider sx={{ my: 1 }} />
                    <Typography
                      variant="h6"
                      fontWeight={600}
                      mb={2}
                      color="text.primary"
                    >
                      Contact Information
                    </Typography>
                  </Grid>

                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      label="Email Address"
                      type="email"
                      {...register("email", {
                        required: "Email is required",
                        pattern: {
                          value:
                            /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
                          message:
                            "Please enter a valid email address (e.g., user@example.com)",
                        },
                        validate: {
                          noSpaces: (value) =>
                            !/\s/.test(value) || "Email cannot contain spaces",
                          validDomain: (value) => {
                            const domain = value.split("@")[1];
                            return (
                              !domain ||
                              domain.includes(".") ||
                              "Email must have a valid domain (e.g., .com, .org)"
                            );
                          },
                        },
                      })}
                      error={!!errors.email}
                      helperText={errors.email?.message}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <Email color="action" />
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

                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      label="Phone Number"
                      placeholder="e.g., +94771234567 or 0771234567"
                      {...register("phone", {
                        required: "Phone number is required",
                        pattern: {
                          value:
                            /^[+]?[(]?[0-9]{1,4}[)]?[-\s.]?[(]?[0-9]{1,4}[)]?[-\s.]?[0-9]{1,9}$/,
                          message:
                            "Please enter a valid phone number (10-15 digits)",
                        },
                        minLength: {
                          value: 10,
                          message: "Phone number must be at least 10 digits",
                        },
                        maxLength: {
                          value: 15,
                          message: "Phone number cannot exceed 15 digits",
                        },
                        validate: {
                          hasNumbers: (value) => {
                            const numbersOnly = value.replace(/\D/g, "");
                            return (
                              numbersOnly.length >= 10 ||
                              "Phone number must have at least 10 digits"
                            );
                          },
                        },
                      })}
                      error={!!errors.phone}
                      helperText={errors.phone?.message}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <Phone color="action" />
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

                  {/* Security */}
                  <Grid item xs={12}>
                    <Divider sx={{ my: 1 }} />
                    <Typography
                      variant="h6"
                      fontWeight={600}
                      mb={2}
                      color="text.primary"
                    >
                      Security
                    </Typography>
                  </Grid>

                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="Password"
                      type={showPassword ? "text" : "password"}
                      {...register("password", {
                        required: "Password is required",
                        minLength: {
                          value: 8,
                          message: "Password must be at least 8 characters",
                        },
                        maxLength: {
                          value: 128,
                          message: "Password cannot exceed 128 characters",
                        },
                        validate: {
                          hasUpperCase: (value) =>
                            /[A-Z]/.test(value) ||
                            "Password must contain at least one uppercase letter",
                          hasLowerCase: (value) =>
                            /[a-z]/.test(value) ||
                            "Password must contain at least one lowercase letter",
                          hasNumber: (value) =>
                            /[0-9]/.test(value) ||
                            "Password must contain at least one number",
                          hasSpecialChar: (value) =>
                            /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(value) ||
                            "Password must contain at least one special character (!@#$%^&*)",
                          noSpaces: (value) =>
                            !/\s/.test(value) ||
                            "Password cannot contain spaces",
                        },
                      })}
                      error={!!errors.password}
                      helperText={
                        errors.password?.message ||
                        "Must be 8+ characters with uppercase, lowercase, number, and special character"
                      }
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <Lock color="action" />
                          </InputAdornment>
                        ),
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

                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="Confirm Password"
                      type={showConfirmPassword ? "text" : "password"}
                      {...register("confirmPassword", {
                        required: "Please confirm your password",
                        validate: (value) =>
                          value === password || "Passwords do not match",
                      })}
                      error={!!errors.confirmPassword}
                      helperText={errors.confirmPassword?.message}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <Lock color="action" />
                          </InputAdornment>
                        ),
                        endAdornment: (
                          <InputAdornment position="end">
                            <IconButton
                              onClick={handleToggleConfirmPassword}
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
                        "& .MuiOutlinedInput-root": {
                          borderRadius: 2,
                        },
                      }}
                    />
                  </Grid>

                  {/* Terms and Conditions */}
                  <Grid item xs={12}>
                    <FormControlLabel
                      control={
                        <Checkbox
                          {...register("acceptTerms", {
                            required: "Please accept the terms and conditions",
                          })}
                          color="primary"
                        />
                      }
                      label={
                        <Typography variant="body2" color="text.secondary">
                          I agree to the{" "}
                          <Typography
                            component="span"
                            color="primary.main"
                            sx={{ cursor: "pointer" }}
                          >
                            Terms of Service
                          </Typography>{" "}
                          and{" "}
                          <Typography
                            component="span"
                            color="primary.main"
                            sx={{ cursor: "pointer" }}
                          >
                            Privacy Policy
                          </Typography>
                        </Typography>
                      }
                    />
                    {errors.acceptTerms && (
                      <Typography
                        variant="caption"
                        color="error.main"
                        display="block"
                        mt={1}
                      >
                        {errors.acceptTerms.message}
                      </Typography>
                    )}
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
                        "Create Account"
                      )}
                    </Button>
                  </Grid>
                </Grid>
              </form>

              <Divider sx={{ my: 3 }}>
                <Typography variant="body2" color="text.secondary">
                  Already have an account?
                </Typography>
              </Divider>

              {/* Login Link */}
              <Box textAlign="center">
                <Button
                  onClick={() => navigate('/login', { state: { from } })}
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
                  Sign In Instead
                </Button>
              </Box>
            </CardContent>
          </Card>
        </motion.div>
      </Container>
    </Box>
  );
};

export default RegisterPage;
