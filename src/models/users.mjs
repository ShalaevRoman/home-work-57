import mongoose from 'mongoose'

const userSchema = new mongoose.Schema({
  name:     { type: String, required: true },
  email:    { type: String, unique: true, sparse: true },
  password: { type: String },
})

export const User = mongoose.model('User', userSchema)

export const users = {
  set: (id, data) => User.create(data),
}