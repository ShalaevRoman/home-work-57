import { Router } from 'express'
import { getDb } from '../db.mjs'

const router = Router()

router.get('/', async (req, res, next) => {
  try {
    const db = getDb()
    const items = await db.collection('items').find({}).toArray()
    res.json(items)
  } catch (err) {
    next(err)
  }
})

export default router
