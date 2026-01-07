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

interface BookData {
  title?: string;
  year?: number;
  author?: string;
  publisher?: string;
  rating?: number;
  pages?: number;
  isbn?: string;
}

interface ValidationResult {
  valid: boolean;
  error?: string;
}

function validateUpdateData(data: BookData): ValidationResult {
  // Check if trying to update ISBN (immutable)
  if (data.isbn !== undefined) {
    return { valid: false, error: 'ISBN cannot be updated' };
  }

  // Validate year
  if (data.year !== undefined) {
    if (typeof data.year !== 'number' || data.year < 1000 || data.year > 9999) {
      return { valid: false, error: 'Year must be a number between 1000 and 9999' };
    }
  }

  // Validate rating
  if (data.rating !== undefined) {
    if (typeof data.rating !== 'number' || data.rating < 1 || data.rating > 5) {
      return { valid: false, error: 'Rating must be a number between 1 and 5' };
    }
  }

  // Validate pages
  if (data.pages !== undefined) {
    if (typeof data.pages !== 'number' || data.pages <= 0) {
      return { valid: false, error: 'Pages must be a positive number' };
    }
  }

  // Validate string fields
  if (data.title !== undefined) {
    if (typeof data.title !== 'string' || data.title.trim() === '') {
      return { valid: false, error: 'Title must be a non-empty string' };
    }
  }

  if (data.author !== undefined) {
    if (typeof data.author !== 'string' || data.author.trim() === '') {
      return { valid: false, error: 'Author must be a non-empty string' };
    }
  }

  if (data.publisher !== undefined) {
    if (typeof data.publisher !== 'string' || data.publisher.trim() === '') {
      return { valid: false, error: 'Publisher must be a non-empty string' };
    }
  }

  return { valid: true };
}

function convertToDynamoDBFormat(data: BookData, isbn: string): any {
  const item: any = {
    isbn: { S: isbn }
  };

  if (data.title !== undefined) item.title = { S: data.title };
  if (data.year !== undefined) item.year = { N: String(data.year) };
  if (data.author !== undefined) item.author = { S: data.author };
  if (data.publisher !== undefined) item.publisher = { S: data.publisher };
  if (data.rating !== undefined) item.rating = { N: String(data.rating) };
  if (data.pages !== undefined) item.pages = { N: String(data.pages) };

  return item;
}

function convertToDTO(item: any): any {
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

function isFullUpdate(data: BookData): boolean {
  // Check if all required fields are present for a full replacement
  return (
    data.title !== undefined &&
    data.year !== undefined &&
    data.author !== undefined &&
    data.publisher !== undefined &&
    data.rating !== undefined &&
    data.pages !== undefined
  );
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
    let requestData: BookData;
    try {
      if (!event.body) {
        return {
          statusCode: 400,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ error: 'Invalid request body' })
        };
      }
      requestData = JSON.parse(event.body);
    } catch (e) {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Invalid request body' })
      };
    }

    // Validate update data
    const validation = validateUpdateData(requestData);
    if (!validation.valid) {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: validation.error })
      };
    }

    const client: any = await getClient();

    // Check if book exists
    const getParams = {
      Key: { isbn: { S: isbn } },
      TableName: process.env.TABLE || 'books'
    };

    const getResult = await client.get(getParams).promise();
    if (!getResult.Item) {
      return {
        statusCode: 404,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Book not found' })
      };
    }

    let updatedItem: any;

    // Determine if this is a full update or partial update
    if (isFullUpdate(requestData)) {
      // Full replacement using put()
      const item = convertToDynamoDBFormat(requestData, isbn);
      const putParams = {
        Item: item,
        TableName: process.env.TABLE || 'books'
      };

      const putResult = await client.put(putParams).promise();
      updatedItem = item;
    } else {
      // Partial update using update()
      const updateAttributes = convertToDynamoDBFormat(requestData, isbn);

      // Remove isbn from update attributes since it's the key
      delete updateAttributes.isbn;

      const updateParams = {
        Key: { isbn: { S: isbn } },
        ExpressionAttributeValues: updateAttributes,
        TableName: process.env.TABLE || 'books'
      };

      const updateResult = await client.update(updateParams).promise();
      updatedItem = updateResult.Attributes;
    }

    // Convert to DTO format for response
    const bookDTO = convertToDTO(updatedItem);

    response = {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bookDTO)
    };

  } catch (e) {
    console.error('Error updating book:', e);
    response = {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Internal server error' })
    };
  }
  return response;
}

export { handler };
