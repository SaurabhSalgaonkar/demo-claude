// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: MIT-0

import 'dotenv/config';
// @ts-ignore - local-db.js is a JavaScript file without type declarations
import localDB from '../../../local-db.js';

async function getClient() {
  if (process.env.LOCAL_DEV) {
    console.log('LOCAL_DEV is set, using local database');
    return localDB;
  }
}

interface BookUpdateRequest {
  title?: string;
  year?: number;
  author?: string;
  publisher?: string;
  rating?: number;
  pages?: number;
}

interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

function validateUpdateFields(body: any): ValidationResult {
  const errors: string[] = [];

  // Check if body is valid
  if (!body || typeof body !== 'object') {
    return { isValid: false, errors: ['Invalid request body'] };
  }

  // ISBN should not be in the update request
  if ('isbn' in body) {
    errors.push('ISBN cannot be updated');
  }

  // Validate year if provided
  if (body.year !== undefined) {
    if (typeof body.year !== 'number' || body.year < 1000 || body.year > 9999) {
      errors.push('Year must be a number between 1000 and 9999');
    }
  }

  // Validate rating if provided
  if (body.rating !== undefined) {
    if (typeof body.rating !== 'number' || body.rating < 1 || body.rating > 5) {
      errors.push('Rating must be a number between 1 and 5');
    }
  }

  // Validate pages if provided
  if (body.pages !== undefined) {
    if (typeof body.pages !== 'number' || body.pages <= 0) {
      errors.push('Pages must be a positive number');
    }
  }

  // Validate string fields if provided
  if (body.title !== undefined) {
    if (typeof body.title !== 'string' || body.title.trim() === '') {
      errors.push('Title must be a non-empty string');
    }
  }

  if (body.author !== undefined) {
    if (typeof body.author !== 'string' || body.author.trim() === '') {
      errors.push('Author must be a non-empty string');
    }
  }

  if (body.publisher !== undefined) {
    if (typeof body.publisher !== 'string' || body.publisher.trim() === '') {
      errors.push('Publisher must be a non-empty string');
    }
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

function convertToDynamoDBFormat(isbn: string, data: BookUpdateRequest): any {
  const item: any = {
    isbn: { S: isbn }
  };

  if (data.title !== undefined) {
    item.title = { S: data.title };
  }
  if (data.year !== undefined) {
    item.year = { N: data.year.toString() };
  }
  if (data.author !== undefined) {
    item.author = { S: data.author };
  }
  if (data.publisher !== undefined) {
    item.publisher = { S: data.publisher };
  }
  if (data.rating !== undefined) {
    item.rating = { N: data.rating.toString() };
  }
  if (data.pages !== undefined) {
    item.pages = { N: data.pages.toString() };
  }

  return item;
}

function convertFromDynamoDBFormat(item: any): any {
  if (!item) {
    return null;
  }

  return {
    isbn: item.isbn.S,
    title: item.title.S,
    year: parseInt(item.year.N, 10),
    author: item.author.S,
    publisher: item.publisher.S,
    rating: parseInt(item.rating.N, 10),
    pages: parseInt(item.pages.N, 10)
  };
}

function isPartialUpdate(body: BookUpdateRequest): boolean {
  const updateableFields = ['title', 'year', 'author', 'publisher', 'rating', 'pages'];
  const providedFields = Object.keys(body).filter(key => updateableFields.includes(key));
  return providedFields.length < updateableFields.length;
}

async function handler(event: any): Promise<any> {
  let response: any;

  try {
    // Extract ISBN from path parameters
    const isbn = event.pathParameters?.id;

    if (!isbn) {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'ISBN is required' })
      };
    }

    // Parse request body
    let body: BookUpdateRequest;
    try {
      body = JSON.parse(event.body || '{}');
    } catch (e) {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Invalid request body' })
      };
    }

    // Validate fields
    const validation = validateUpdateFields(body);
    if (!validation.isValid) {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: validation.errors.join(', ') })
      };
    }

    const client: any = await getClient();

    // Check if book exists
    const getParams = {
      Key: { isbn: { S: isbn } },
      TableName: process.env.TABLE || 'books'
    };

    const existingBook = await client.get(getParams).promise();

    if (!existingBook.Item) {
      return {
        statusCode: 404,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Book not found' })
      };
    }

    // Determine if this is a partial or full update
    const partial = isPartialUpdate(body);
    let updatedItem: any;

    if (partial) {
      // Partial update using update()
      const updateAttributes = convertToDynamoDBFormat(isbn, body);
      delete updateAttributes.isbn; // Remove ISBN from update attributes

      const updateParams = {
        Key: { isbn: { S: isbn } },
        ExpressionAttributeValues: updateAttributes,
        TableName: process.env.TABLE || 'books'
      };

      const updateResult = await client.update(updateParams).promise();
      updatedItem = updateResult.Attributes;
    } else {
      // Full update using put()
      const fullItem = convertToDynamoDBFormat(isbn, body);

      const putParams = {
        Item: fullItem,
        TableName: process.env.TABLE || 'books'
      };

      await client.put(putParams).promise();
      updatedItem = fullItem;
    }

    // Convert to DTO format for response
    const bookDto = convertFromDynamoDBFormat(updatedItem);

    response = {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bookDto)
    };

  } catch (e) {
    console.error('Error in update handler:', e);
    response = {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Internal server error' })
    };
  }

  return response;
}

export { handler };
