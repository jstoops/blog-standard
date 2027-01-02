import { auth0 } from '../../lib/auth0';
import { ObjectId } from 'mongodb';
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

    const { postId } = req.body;

    await db.collection('posts').deleteOne({
      userId: userProfile._id,
      _id: new ObjectId(postId),
    });

    res.status(200).json({ success: true });
  } catch (e) {
    console.log('ERROR TRYING TO DELETE A POST: ', e);
  }
  return;
});
