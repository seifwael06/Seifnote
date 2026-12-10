import { test } from 'node:test';
import assert from 'node:assert/strict';
import { postsForWallet, filterPosts, paginate } from '../src/posts.mjs';

const posts = Array.from({ length: 8 }, (_, id) => ({ id, sender: id % 2 ? '0xABC' : '0xDEF', message: id === 3 ? 'Hello Alice' : `Note ${id}`, timestamp: 100 + id }));
test('My Posts follows the selected wallet without case sensitivity', () => {
  assert.equal(postsForWallet(posts, '0xabc').length, 4);
  assert.equal(postsForWallet(posts, '').length, 0);
  assert.ok(postsForWallet(posts, '0xdef').every(post => post.sender === '0xDEF'));
});
test('search, date sort, and pagination work together', () => {
  assert.equal(filterPosts(posts, 'aLiCe', 'newest')[0].id, 3);
  assert.equal(filterPosts(posts, '0XABC', 'newest').length, 4);
  assert.equal(filterPosts(posts, '', 'newest')[0].id, 7);
  assert.equal(filterPosts(posts, '', 'oldest')[0].id, 0);
  assert.equal(paginate(posts, 2, 6).items.length, 2);
  assert.equal(paginate(posts, 50, 6).current, 2);
});
