import { Router } from 'express'
import { ObjectId } from 'mongodb'
import { getDb } from '../db.mjs'

const router = Router()

function toObjectId(id) {
  if (!ObjectId.isValid(id)) return null
  return new ObjectId(id)
}

// GET /data?fields=name,price — знайти всі документи з опційною проекцією
router.get('/', async (req, res, next) => {
  try {
    const col = getDb().collection('items')
    let projection = {}
    if (req.query.fields) {
      req.query.fields.split(',').forEach(f => { projection[f.trim()] = 1 })
    }
    const options = Object.keys(projection).length ? { projection } : {}
    const items = await col.find({}, options).toArray()
    res.json(items)
  } catch (err) {
    next(err)
  }
})

// POST /data — insertOne
router.post('/', async (req, res, next) => {
  try {
    if (!req.body || Object.keys(req.body).length === 0) {
      return res.status(400).send('Bad Request')
    }
    const result = await getDb().collection('items').insertOne(req.body)
    res.status(201).json({ _id: result.insertedId, ...req.body })
  } catch (err) {
    next(err)
  }
})

// POST /data/many — insertMany (тіло: масив документів)
router.post('/many', async (req, res, next) => {
  try {
    if (!Array.isArray(req.body) || req.body.length === 0) {
      return res.status(400).send('Bad Request')
    }
    const result = await getDb().collection('items').insertMany(req.body)
    res.status(201).json({ insertedCount: result.insertedCount, insertedIds: result.insertedIds })
  } catch (err) {
    next(err)
  }
})

// PUT /data/many — updateMany (тіло: { filter, update })
router.put('/many', async (req, res, next) => {
  try {
    const { filter, update } = req.body ?? {}
    if (!filter || !update) return res.status(400).send('Bad Request')
    const result = await getDb().collection('items').updateMany(filter, { $set: update })
    res.json({ modifiedCount: result.modifiedCount })
  } catch (err) {
    next(err)
  }
})

// DELETE /data/many — deleteMany (тіло: { filter })
router.delete('/many', async (req, res, next) => {
  try {
    const { filter } = req.body ?? {}
    if (!filter) return res.status(400).send('Bad Request')
    const result = await getDb().collection('items').deleteMany(filter)
    res.json({ deletedCount: result.deletedCount })
  } catch (err) {
    next(err)
  }
})

// PUT /data/:id — updateOne за _id (тіло: поля для оновлення)
router.put('/:id', async (req, res, next) => {
  try {
    const id = toObjectId(req.params.id)
    if (!id) return res.status(400).send('Invalid ID')
    if (!req.body || Object.keys(req.body).length === 0) {
      return res.status(400).send('Bad Request')
    }
    const result = await getDb().collection('items').updateOne(
      { _id: id },
      { $set: req.body }
    )
    if (result.matchedCount === 0) return res.status(404).send('Not Found')
    res.json({ _id: req.params.id, ...req.body })
  } catch (err) {
    next(err)
  }
})

// PUT /data/:id/replace — replaceOne за _id (тіло: новий документ)
router.put('/:id/replace', async (req, res, next) => {
  try {
    const id = toObjectId(req.params.id)
    if (!id) return res.status(400).send('Invalid ID')
    if (!req.body || Object.keys(req.body).length === 0) {
      return res.status(400).send('Bad Request')
    }
    const result = await getDb().collection('items').replaceOne({ _id: id }, req.body)
    if (result.matchedCount === 0) return res.status(404).send('Not Found')
    res.json({ _id: req.params.id, ...req.body })
  } catch (err) {
    next(err)
  }
})

// DELETE /data/:id — deleteOne за _id
router.delete('/:id', async (req, res, next) => {
  try {
    const id = toObjectId(req.params.id)
    if (!id) return res.status(400).send('Invalid ID')
    const result = await getDb().collection('items').deleteOne({ _id: id })
    if (result.deletedCount === 0) return res.status(404).send('Not Found')
    res.status(204).send()
  } catch (err) {
    next(err)
  }
})

export default router
