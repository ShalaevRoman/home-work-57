import { User, users } from '../models/users.mjs'

export const getUsers = async (req, res, next) => {
  try {
    const users = await User.find()
    res.render('users.pug', { users })
  } catch (err) {
    next(err)
  }
}

export const createUser = async (req, res, next) => {
  try {
    const { name } = req.body
    const user = await users.set(null, { name })
    res.status(201).json({ id: user._id, name: user.name })
  } catch (err) {
    next(err)
  }
}

export const getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.userId)
    if (!user) return res.status(404).send('Not Found')
    res.render('user.pug', { user })
  } catch (err) {
    next(err)
  }
}

export const updateUser = async (req, res, next) => {
  try {
    const { name } = req.body
    const user = await User.findByIdAndUpdate(
      req.params.userId,
      { name },
      { new: true }
    )
    if (!user) return res.status(404).send('Not Found')
    res.json({ id: user._id, name: user.name })
  } catch (err) {
    next(err)
  }
}

export const deleteUser = async (req, res, next) => {
  try {
    const user = await User.findByIdAndDelete(req.params.userId)
    if (!user) return res.status(404).send('Not Found')
    res.status(204).send()
  } catch (err) {
    next(err)
  }
}
