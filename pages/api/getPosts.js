import { auth0 } from '../../lib/auth0';
import clientPromise from '../../lib/mongodb';

export default auth0.withApiAuthRequired(async function handler(req, res) {
  try {
    const {
      user: { sub },
    } = await auth0.getSession(req);
    const client = await clientPromise;
    const db = client.db('blogstandard');
    const userProfile = await db.collection('users').findOne({
      auth0Id: sub,
    });

    const { lastPostDate, getNewerPosts } = req.body;

    const posts = await db
      .collection('posts')
      .find({
        userId: userProfile._id,
        created: { [getNewerPosts ? '$gt' : '$lt']: new Date(lastPostDate) },
      })
      .limit(getNewerPosts ? 0 : 5)
      .sort({ created: -1 })
      .toArray();

    res.status(200).json({ posts });
    return;
  } catch (e) {}
});
