const authService = require("../services/authService");

const register = async (req, res) => {
  try {
    const { name, email, password, phone, address } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "Name, email and password are required",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Password should be at least 6 characters",
      });
    }

    const result = await authService.registerClient({
      name,
      email,
      password,
      phone,
      address,
    });

    return res.status(201).json({
      message: "Client registered successfully",
      data: result,
    });
  } catch (error) {
    return res.status(400).json({
      message: error.message,
    });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required",
      });
    }

    const result = await authService.login({
      email,
      password,
    });

    return res.status(200).json({
      message: "Login successful",
      data: result,
    });
  } catch (error) {
    return res.status(401).json({
      message: error.message,
    });
  }
};

const me = async (req, res) => {
  return res.status(200).json({
    message: "Current user",
    data: req.user,
  });
};

const updateMe = async (req, res) => {
  try {
    const user = await authService.updateMe(req.user, req.body);

    return res.status(200).json({
      message: "Profile updated successfully",
      data: user,
    });
  } catch (error) {
    return res.status(400).json({
      message: error.message,
    });
  }
};

const updateMyPassword = async (req, res) => {
  try {
    await authService.updateMyPassword(req.user, req.body);

    return res.status(200).json({
      message: "Password updated successfully",
    });
  } catch (error) {
    return res.status(400).json({
      message: error.message,
    });
  }
};

module.exports = {
  register,
  login,
  me,
  updateMe,
  updateMyPassword,
};
