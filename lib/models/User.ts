
import { Schema, model, models, Document } from 'mongoose';
import bcrypt from 'bcryptjs';
export interface IUser extends Document {
  name: string;
  email: string;
  password: string;
  role: 'student' | 'security' | 'ambulance';
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { 
      type: String, 
      required: true, 
      enum: ['student', 'security', 'ambulance'] 
    },
  },
  { timestamps: true }
);

userSchema.pre("save", async function save(next) {
  if (!this.isModified("password")) {
    next();
    return;
  }

  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error as Error);
  }
});

userSchema.methods.comparePassword = async function (candidatePassword: string) {
  if (typeof this.password !== "string") {
    return false;
  }

  if (!this.password.startsWith("$2")) {
    // Backward compatibility for old plain-text records.
    return candidatePassword === this.password;
  }

  return bcrypt.compare(candidatePassword, this.password);
};

export default models.User || model<IUser>('User', userSchema);
