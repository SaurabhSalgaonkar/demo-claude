import express from 'express';
import { handler } from './dist/index.js';
const app = express();
const port = 3000;

app.use(express.json());


const invokeLambda = async (handlerFunction, event) => {
  return await handlerFunction(event, {});
};

// Define routes
app.get('/books', async (req, res) => {
  try {
    const event = {
      httpMethod: 'GET',
      resource: '/books',
      pathParameters: null
    };
    const result = await invokeLambda(handler, event);
    res.status(result.statusCode).json(JSON.parse(result.body));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/books/:id', async (req, res) => {
  try {
    const event = {
      httpMethod: 'GET',
      resource: '/books/{id}',
      pathParameters: { id: req.params.id }
    };
    const result = await invokeLambda(handler, event);
    res.status(result.statusCode).json(JSON.parse(result.body));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/books', async (req, res) => {
  try {
    const event = {
      httpMethod: 'POST',
      resource: '/books',
      body: JSON.stringify(req.body)
    };
    const result = await invokeLambda(handler, event);
    res.status(result.statusCode).json(JSON.parse(result.body));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/books/:id', async (req, res) => {
  try {
    const event = {
      httpMethod: 'PUT',
      resource: '/books/{id}',
      pathParameters: { id: req.params.id },
      body: JSON.stringify(req.body)
    };
    const result = await invokeLambda(handler, event);
    res.status(result.statusCode).json(JSON.parse(result.body));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/books/:id', async (req, res) => {
  try {
    const event = {
      httpMethod: 'DELETE',
      resource: '/books/{id}',
      pathParameters: { id: req.params.id }
    };
    const result = await invokeLambda(handler, event);
    res.status(result.statusCode).json(JSON.parse(result.body));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(port, () => {
  console.log(`Books API running at http://localhost:${port}`);
});

export default app;