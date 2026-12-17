import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const sessionSchema = new mongoose.Schema(
  {
    tokenHash: { type: String, required: true },
    userAgent: { type: String, default: "", maxlength: 500 },
    ipHash: { type: String, default: null },
    createdAt: { type: Date, default: Date.now },
    lastUsedAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, required: true },
  },
  { _id: true },
);

const userSchema = new mongoose.Schema(
  {
    firstname: {
      type: String,
      required: [true, "First name is required"],
      trim: true,
      minlength: [2, "First name must be at least 2 characters"],
      maxlength: [50, "First name cannot exceed 50 characters"],
    },
    lastname: {
      type: String,
      required: [true, "Last name is required"],
      trim: true,
      minlength: [2, "Last name must be at least 2 characters"],
      maxlength: [50, "Last name cannot exceed 50 characters"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please provide a valid email"],
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [6, "Password must be at least 6 characters"],
      select: false, // Don't return password by default
    },
    phone: {
      type: String,
      required: [true, "Phone number is required"],
      trim: true,
      match: [/^[0-9]{10}$/, "Please provide a valid 10-digit phone number"],
    },
    profileImage: {
      type: String,
      default: "",
    },
    profileImagePublicId: {
      type: String,
      default: "",
    },
    title: {
      type: String,
      trim: true,
      maxlength: [80, "Title cannot exceed 80 characters"],
      default: "",
    },
    username: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: [40, "Username cannot exceed 40 characters"],
      default: "",
    },
    address: {
      city: {
        type: String,
        required: [true, "City is required"],
        trim: true,
      },
      state: {
        type: String,
        required: [true, "State is required"],
        trim: true,
      },
      country: {
        type: String,
        default: "India",
        trim: true,
      },
      pincode: {
        type: String,
        required: [true, "Pincode is required"],
        match: [/^[0-9]{6}$/, "Please provide a valid 6-digit pincode"],
      },
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    isGuest: {
      type: Boolean,
      default: false,
      index: true,
    },
    guestExpiresAt: {
      type: Date,
      default: null,
      index: true,
    },
    role: {
      type: String,
      // Account-level workspace role. Team-specific access is stored separately
      // on Team.memberRoles, so a user can have a different role per team.
      enum: ["owner", "admin", "editor", "viewer"],
      default: "owner",
    },
    // Each entry is one signed-in device/browser. Storing multiple sessions
    // (instead of a single shared refreshToken) lets us revoke one device
    // without logging out every other one.
    sessions: {
      type: [sessionSchema],
      select: false,
      default: [],
    },
    otpAttempts: {
      type: Number,
      default: 0,
    },
    otpLockedUntil: {
      type: Date,
    },
  },
  {
    timestamps: true,
  },
);

// Hash password before saving
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Method to compare password
userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Method to check if OTP is locked
userSchema.methods.isOTPLocked = function () {
  return this.otpLockedUntil && this.otpLockedUntil > Date.now();
};

const User = mongoose.models.User || mongoose.model("User", userSchema);

export default User;
