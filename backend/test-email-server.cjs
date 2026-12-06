const express = require('express')

const app = express()
app.use(express.json())

let ultimoCorreo = null

app.post('/v3/smtp/email', (req, res) => {
    ultimoCorreo = req.body
    res.status(201).json({ messageId: 'test-email' })
})

app.get('/last-email', (req, res) => {
    res.json(ultimoCorreo)
})

app.delete('/last-email', (req, res) => {
    ultimoCorreo = null
    res.sendStatus(204)
})

app.listen(3001, '127.0.0.1', () => {
    console.log('Servidor de correos E2E escuchando en puerto 3001')
})