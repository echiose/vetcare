const jwt = require("jsonwebtoken"); // import jsonwebtoken library to handle JWT token creation and verification for authentication
const prisma = require("../config/prisma");// import Prisma client to interact with the database for user retrieval and validation in the authentication process

const protect = async (req, res, next) => { // verifying the presence and validity of a JWT token in the Authorization header of incoming requests
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Not authorized, token missing",
      });
    }
 // extract the token from the Authorization header
    const token = authHeader.split(" ")[1]; 

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      include: {
        ownerProfile: true,
        doctorProfile: true,
      },
    });

    if (!user || !user.isActive) {
      return res.status(401).json({
        message: "User not found or inactive",
      });
    }

    req.user = {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      ownerProfile: user.ownerProfile,
      doctorProfile: user.doctorProfile,
    };

    next();
  } catch (error) {
    return res.status(401).json({
      message: "Not authorized, token invalid",
    });
  }
};

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        message: "Forbidden: insufficient permissions",
      });
    }

    next();
  };
};

module.exports = {
  protect,
  authorize,
};