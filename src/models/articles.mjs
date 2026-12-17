import mongoose from 'mongoose'

const articleSchema = new mongoose.Schema({
  title: { type: String, required: true },
})

export const Article = mongoose.model('Article', articleSchema)
