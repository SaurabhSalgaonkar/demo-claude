// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: MIT-0

import { handler as createHandler } from './books/create/index.js';
import { handler as getAllHandler } from './books/get-all/index.js';

async function handler(event: any): Promise<any> {
  console.log('Event:', JSON.stringify(event, null, 2));

  const { httpMethod, resource } = event;

  // Route to appropriate handler based on HTTP method and resource
  if (httpMethod === 'GET' && resource === '/books') {
    return await getAllHandler();
  } else if (httpMethod === 'POST' && resource === '/books') {
    return await createHandler(event);
  } else if (httpMethod === 'GET' && resource === '/books/{id}') {
    // TODO: Implement get by ID handler
    return {
      statusCode: 501,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Get by ID not implemented yet' })
    };
  } else if (httpMethod === 'PUT' && resource === '/books/{id}') {
    // TODO: Implement update handler
    return {
      statusCode: 501,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Update not implemented yet' })
    };
  } else if (httpMethod === 'DELETE' && resource === '/books/{id}') {
    // TODO: Implement delete handler
    return {
      statusCode: 501,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Delete not implemented yet' })
    };
  }

  return {
    statusCode: 404,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: 'Not found' })
  };
}

export { handler };
