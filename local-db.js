// Simple in-memory database for local development
class LocalDB {
  constructor() {
    this.books = new Map();
    // Add some sample data in DynamoDB format
    this.books.set('978-0132350884', {
      isbn: { S: '978-0132350884' },
      title: { S: 'Clean Code: A Handbook of Agile Software Craftsmanship' },
      year: { N: '2008' },
      author: { S: 'Robert C. Martin' },
      publisher: { S: 'Prentice Hall' },
      rating: { N: '5' },
      pages: { N: '464' }
    });
    this.books.set('978-0201633610', {
      isbn: { S: '978-0201633610' },
      title: { S: 'Design Patterns: Elements of Reusable Object-Oriented Software' },
      year: { N: '1994' },
      author: { S: 'Gang of Four' },
      publisher: { S: 'Addison-Wesley' },
      rating: { N: '5' },
      pages: { N: '416' }
    });
  }

  // Return a promise-compatible object
  put(params) {
    const promise = () => {
      this.books.set(params.Item.isbn.S, params.Item);
      return Promise.resolve({ Item: params.Item });
    };
    return { promise };
  }

  get(params) {
    const promise = () => {
      const item = this.books.get(params.Key.isbn.S);
      return Promise.resolve({ Item: item });
    };
    return { promise };
  }

  scan(params) {
    const promise = () => {
      return Promise.resolve({ Items: Array.from(this.books.values()) });
    };
    return { promise };
  }

  delete(params) {
    const promise = () => {
      this.books.delete(params.Key.isbn.S);
      return Promise.resolve({});
    };
    return { promise };
  }

  update(params) {
    const promise = () => {
      const isbn = params.Key.isbn.S;
      if (this.books.has(isbn)) {
        const item = this.books.get(isbn);
        // Simple update logic
        this.books.set(isbn, { ...item, ...params.ExpressionAttributeValues });
      }
      return Promise.resolve({ Attributes: this.books.get(isbn) });
    };
    return { promise };
  }
}

export default new LocalDB();
