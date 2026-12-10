export function postsForWallet(posts, account) {
  return account ? posts.filter(post => post.sender.toLowerCase() === account.toLowerCase()) : [];
}
export function filterPosts(posts, query, sort) {
  const search = query.toLowerCase();
  return posts.filter(post => `${post.message} ${post.sender}`.toLowerCase().includes(search)).sort((a, b) => sort === 'newest' ? b.timestamp - a.timestamp || b.id - a.id : a.timestamp - b.timestamp || a.id - b.id);
}
export function paginate(posts, page, pageSize) {
  const pages = Math.max(1, Math.ceil(posts.length / pageSize));
  const current = Math.max(1, Math.min(page, pages));
  return { pages, current, items: posts.slice((current - 1) * pageSize, current * pageSize) };
}
