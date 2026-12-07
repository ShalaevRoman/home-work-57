import { Router } from 'express'
import { randomUUID } from 'crypto'
import bcrypt from 'bcryptjs'
import passport, { authUsers } from '../config/passport.mjs'

const router = Router()

router.post('/register', async (req, res) => {
  if (!req.body) return res.status(400).send('Bad Request')
  const { email, password } = req.body
  if (!email || typeof email !== 'string' || email.trim() === '' ||
      !password || typeof password !== 'string' || password.trim() === '') {
    return res.status(400).send('Bad Request')
  }
  if ([...authUsers.values()].find(u => u.email === email)) {
    return res.status(409).send('User already exists')
  }
  const id = randomUUID()
  const hashedPassword = await bcrypt.hash(password, 10)
  if ([...authUsers.values()].find(u => u.email === email)) {
    return res.status(409).send('User already exists')
  }
  authUsers.set(id, { id, email, password: hashedPassword })
  res.status(201).json({ id, email })
})

router.post('/login', (req, res, next) => {
  passport.authenticate('local', (err, user) => {
    if (err) return next(err)
    if (!user) return res.status(401).send('Unauthorized')
    req.logIn(user, (err) => {
      if (err) return next(err)
      res.json({ id: user.id, email: user.email })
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