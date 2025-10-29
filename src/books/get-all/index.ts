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

async function handler(): Promise<any> {
  let response: any;
  try {
    const client: any = await getClient();

    const params = {
      TableName: process.env.TABLE || 'books'
    };

    const result = await client.scan(params).promise();

    const bookDtos = result.Items?.map((item: any) => ({
      isbn: item['isbn'].S,
      title: item['title'].S,
      year: parseInt(item['year'].N!, 10),
      author: item['author'].S,
      publisher: item['publisher'].S,
      rating: parseInt(item['rating'].N!, 10),
      pages: parseInt(item['pages'].N!, 10)
    }));

    response = {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bookDtos)
    };

  } catch (e) {
    console.error('Error in handler:', e);
    response = {
      statusCode: 500,
      headers: {},
      body: JSON.stringify({ error: 'Internal server error' })
    };
  }
  return response;
}

export { handler };