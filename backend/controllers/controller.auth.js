// controllers/authController.js

import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import User from "../models/user.js";

// Generate Token
const generateToken = (user) => {
  return jwt.sign(user, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
};

// Register
export const register = async (req, res) => {
  try {
    const { firstName, lastName, occupation, email, password, DOB } = req.body;

    console.log("RE ==", req.body)
    // Validations
    if (!firstName?.trim()) {
      return res.status(400).json({
        success: false,
        message: "First name is required",
      });
    }

    if (!lastName?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Last name is required",
      });
    }

    if (!email?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Email is required",
      });
    }

    // Email format validation
    const emailRegex =
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Invalid email format",
      });
    }

    // Password validation
    if (!password || password.length < 6) {
      return res.status(400).json({
        success: false,
        message:
          "Password must be at least 6 characters",
      });
    }

    // DOB validation
    if (!DOB) {
      return res.status(400).json({
        success: false,
        message: "Date of birth is required",
      });
    }

    const cleanOccupation =
      occupation?.trim() || "";

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "User already exists",
      });
    }

    console.log(email)

    const hashedPassword = await bcrypt.hash(password, 10);

    let user = await User.create({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      occupation: cleanOccupation,
      email: email.trim().toLowerCase(),
      password: hashedPassword,
      DOB,
    });

    const token = generateToken({ user_id: user._id, email: user.email });

    const options = {
      maxAge: 1000 * 60 * 60 * 24 * 7,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
    }

    return res
      .cookie("token", token, options)
      .status(201)
      .json({
        message: "User Registeration Successful!",
        success: true,
        token,
        user: { ...user, password: undefined }
      });

  } catch (error) {
    console.log("Error while saving user:", error.message)
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Login
export const login = async (req, res) => {
  try {
    // Defensive: req.body may be undefined if body-parsing middleware
    // is not present or request Content-Type is unexpected.
    console.log('AUTH LOGIN - headers:', req.headers?.['content-type'])
    console.log('AUTH LOGIN - body present?', !!req.body)

    const { email, password } = req.body || {};


    if (!email) {
      return res.status(400).json({ success: false, message: 'Missing email in request body' })
    }

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Invalid credentials",
      });
    }

    const isMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: "Invalid credentials",
      });
    }

    const token = generateToken({ user_id: user._id, email: user.email });

    const options = {
      maxAge: 1000 * 60 * 60 * 24 * 7,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
    }

    return res
      .cookie("token", token, options)
      .status(200)
      .json({
        success: true,
        token,
        user: { ...user, password: undefined },
        message: "Login Successful!"
      });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Profile
export const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select(
      "-password"
    );

    res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};