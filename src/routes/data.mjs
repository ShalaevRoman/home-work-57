import { Router } from 'express'
import { ObjectId } from 'mongodb'
import { getDb } from '../db.mjs'

const router = Router()

function toObjectId(id) {
  if (!ObjectId.isValid(id)) return null
  return new ObjectId(id)
}

function isPlainObject(val) {
  return val !== null && typeof val === 'object' && !Array.isArray(val)
}

function parseNonNegativeInt(val) {
  if (val === undefined) return null
  if (!/^\d+$/.test(val)) return NaN
  return parseInt(val, 10)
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
    if (!isPlainObject(req.body) || Object.keys(req.body).length === 0) {
      return res.status(400).send('Bad Request')
    }
    const { _id, ...docToInsert } = req.body
    const result = await getDb().collection('items').insertOne(docToInsert)
    res.status(201).json({ _id: result.insertedId, ...docToInsert })
  } catch (err) {
    next(err)
  }
})

// POST /data/many — insertMany (тіло: масив документів)
router.post('/many', async (req, res, next) => {
  try {
    if (!Array.isArray(req.body) || req.body.length === 0 || !req.body.every(isPlainObject)) {
      return res.status(400).send('Bad Request')
    }
    const docs = req.body.map(({ _id, ...rest }) => rest)
    const result = await getDb().collection('items').insertMany(docs)
    res.status(201).json({ insertedCount: result.insertedCount, insertedIds: result.insertedIds })
  } catch (err) {
    next(err)
  }
})

// PUT /data/many — updateMany (тіло: { filter, update })
router.put('/many', async (req, res, next) => {
  try {
    const { filter, update } = req.body ?? {}
    if (!isPlainObject(filter) || !isPlainObject(update)) return res.status(400).send('Bad Request')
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
    if (!isPlainObject(filter)) return res.status(400).send('Bad Request')
    const result = await getDb().collection('items').deleteMany(filter)
    res.json({ deletedCount: result.deletedCount })
  } catch (err) {
    next(err)
  }
})

// GET /data/cursor?sort=field:1&limit=10&skip=0 — ітерація через курсор
router.get('/cursor', async (req, res, next) => {
  try {
    const { sort, limit, skip } = req.query

    const limitNum = parseNonNegativeInt(limit)
    const skipNum = parseNonNegativeInt(skip)

    if (limitNum !== null && isNaN(limitNum)) return res.status(400).send('Bad Request')
    if (skipNum !== null && isNaN(skipNum)) return res.status(400).send('Bad Request')

    let cursor = getDb().collection('items').find({})

    if (sort) {
      const [field, dir] = sort.split(':')
      if (dir !== '1' && dir !== '-1') return res.status(400).send('Bad Request')
      cursor = cursor.sort({ [field]: Number(dir) })
    }
    if (skipNum !== null) cursor = cursor.skip(skipNum)
    if (limitNum !== null) cursor = cursor.limit(limitNum)

    res.setHeader('Content-Type', 'application/json')
    res.write('[')
    let first = true
    for await (const doc of cursor) {
      if (!first) res.write(',')
      res.write(JSON.stringify(doc))
      first = false
    }
    res.write(']')
    res.end()
  } catch (err) {
    if (res.headersSent) {
      res.destroy()
    } else {
      next(err)
    }
  }
})

// GET /data/stats — агрегаційна статистика по колекції items
router.get('/stats', async (req, res, next) => {
  try {
    const result = await getDb().collection('items').aggregate([
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          avgPrice: { $avg: '$price' },
          minPrice: { $min: '$price' },
          maxPrice: { $max: '$price' },
        },
      },
    ]).toArray()
    res.json(result[0] ?? { total: 0 })
  } catch (err) {
    next(err)
  }
})

// PUT /data/:id — updateOne за _id (тіло: поля для оновлення)
router.put('/:id', async (req, res, next) => {
  try {
    const id = toObjectId(req.params.id)
    if (!id) return res.status(400).send('Invalid ID')
    if (!isPlainObject(req.body) || Object.keys(req.body).length === 0) {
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
    if (!isPlainObject(req.body) || Object.keys(req.body).length === 0) {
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
