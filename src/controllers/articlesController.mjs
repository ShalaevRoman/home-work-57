import { Article } from '../models/articles.mjs'

export const getArticles = async (req, res, next) => {
  try {
    const articles = await Article.find()
    res.render('articles.ejs', { articles })
  } catch (err) {
    next(err)
  }
}

export const createArticle = async (req, res, next) => {
  try {
    const { title } = req.body
    const article = await Article.create({ title })
    res.status(201).json({ id: article._id, title: article.title })
  } catch (err) {
    next(err)
  }
}

export const getArticleById = async (req, res, next) => {
  try {
    const article = await Article.findById(req.params.articleId)
    if (!article) return res.status(404).send('Not Found')
    res.render('article.ejs', { article })
  } catch (err) {
    next(err)
  }
}

export const updateArticle = async (req, res, next) => {
  try {
    const { title } = req.body
    const article = await Article.findByIdAndUpdate(
      req.params.articleId,
      { title },
      { new: true }
    )
    if (!article) return res.status(404).send('Not Found')
    res.json({ id: article._id, title: article.title })
  } catch (err) {
    next(err)
  }
}

export const deleteArticle = async (req, res, next) => {
  try {
    const article = await Article.findByIdAndDelete(req.params.articleId)
    if (!article) return res.status(404).send('Not Found')
    res.status(204).send()
  } catch (err) {
    next(err)
  }
}