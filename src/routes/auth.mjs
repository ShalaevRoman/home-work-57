import { Router } from 'express'
import bcrypt from 'bcryptjs'
import passport from '../config/passport.mjs'
import { User } from '../models/users.mjs'

const router = Router()

router.post('/register', async (req, res, next) => {
  try {
    if (!req.body) return res.status(400).send('Bad Request')
    const { email, password } = req.body
    if (!email || typeof email !== 'string' || email.trim() === '' ||
        !password || typeof password !== 'string' || password.trim() === '') {
      return res.status(400).send('Bad Request')
    }
    const hashedPassword = await bcrypt.hash(password, 10)
    const user = await User.create({ name: email, email, password: hashedPassword })
    res.status(201).json({ id: user._id, email: user.email })
  } catch (err) {
    if (err.code === 11000) return res.status(409).send('User already exists')
    next(err)
  }
})

router.post('/login', (req, res, next) => {
  passport.authenticate('local', (err, user) => {
    if (err) return next(err)
    if (!user) return res.status(401).send('Unauthorized')
    req.logIn(user, (err) => {
      if (err) return next(err)
      res.json({ id: user._id, email: user.email })
    })
  })(req, res, next)
})

router.post('/logout', (req, res, next) => {
  req.logout((err) => {
    if (err) return next(err)
    res.json({ message: 'Logged out' })
  })
})

export default router
