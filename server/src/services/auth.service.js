import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/index.js';
import { HttpError } from '../utils/httpError.js';

const BCRYPT_ROUNDS = 10;

// A real hash of a throwaway password. Used so login takes the same time
// whether or not the email exists.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', BCRYPT_ROUNDS);

function signToken(user) {
  return jwt.sign({ sub: user.id }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

function toPublicUser(user) {
  return { id: user.id, email: user.email, name: user.name };
}

export async function register({ name, email, password }) {
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  try {
    const user = await User.create({ name, email, passwordHash });
    return { token: signToken(user), user: toPublicUser(user) };
  } catch (err) {
    // 11000 is MongoDB's "duplicate key": the unique index on email said no
    if (err.code === 11000) throw new HttpError(409, 'Email already registered');
    throw err;
  }
}

export async function login({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');

  const passwordOk = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);

  // Same message for "no such user" and "wrong password" on purpose
  if (!user || !passwordOk) throw new HttpError(401, 'Invalid email or password');

  return { token: signToken(user), user: toPublicUser(user) };
}