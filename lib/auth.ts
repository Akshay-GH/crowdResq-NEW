import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "dev-only-secret-change-me";
const JWT_EXPIRES_IN = "1d";

export type UserRole = "student" | "security" | "ambulance";

export type AuthTokenPayload = {
  id: string;
  email: string;
  role: UserRole;
};

export function generateToken(payload: AuthTokenPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

export function verifyToken(token: string): AuthTokenPayload {
  return jwt.verify(token, JWT_SECRET) as AuthTokenPayload;
}

export async function authenticate(request: Request): Promise<AuthTokenPayload> {
  const token = request.headers.get("authorization")?.split(" ")[1];

  if (!token) {
    throw new Error("Unauthorized");
  }

  try {
    return verifyToken(token);
  } catch {
    throw new Error("Invalid token");
  }
}
