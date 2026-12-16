import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { User, UserRole } from '../models';

export interface AuthUserPayload {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  doctorId?: string | null;
}

// Extend Express Request globally so req.user is recognized everywhere
declare global {
  namespace Express {
    interface Request {
      user?: AuthUserPayload;
    }
  }
}

interface JwtDecoded {
  userId: string;
  role: UserRole;
}

export const protect = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized: No authentication token provided.',
      });
      return;
    }

    const token = authHeader.split(' ')[1];
    const jwtSecret = process.env.JWT_SECRET;

    if (!jwtSecret) {
      res.status(500).json({
        success: false,
        message: 'Server configuration error: JWT secret missing.',
      });
      return;
    }

    const decoded = jwt.verify(token, jwtSecret) as JwtDecoded;
    const user = await User.findById(decoded.userId).select('-passwordHash');

    if (!user || !user.active) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized: User account not found or deactivated.',
      });
      return;
    }

    req.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      doctorId: user.doctorId ? user.doctorId.toString() : null,
    };

    next();
  } catch {
    res.status(401).json({
      success: false,
      message: 'Unauthorized: Invalid or expired token.',
    });
  }
};

export const authorize = (...allowedRoles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized: Authentication required.',
      });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        message: `Forbidden: Role '${req.user.role}' is not permitted to perform this action.`,
      });
      return;
    }

    next();
  };
};