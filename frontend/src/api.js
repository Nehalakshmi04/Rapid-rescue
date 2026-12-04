// Kept for backwards compatibility with older imports. New code uses src/lib/api.ts.
import { get, post } from './lib/api';

export async function postData(endpoint, data) {
  return post(endpoint, data);
}

export async function getData(endpoint) {
  return get(endpoint);
}
