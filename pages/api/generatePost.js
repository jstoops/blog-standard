import { getSession, withApiAuthRequired } from '@auth0/nextjs-auth0';
import { OpenAIApi, Configuration } from 'openai';
import clientPromise from '../../lib/mongodb';
import { giveTokenBack, takeToken } from '../../lib/tokens';

export default withApiAuthRequired(async function handler(req, res) {
  const aiModel = 'gpt-4o-mini';

  let returnToken;

  try {
    const { user } = await getSession(req, res);
    const { topic, keywords } = req.body;

    if (!topic || !keywords) {
      res.status(422).json({ error: 'Enter a topic and keywords' });
      return;
    }

    if (topic.length > 80 || keywords.length > 80) {
      res
        .status(422)
        .json({ error: 'The topic and keywords can each be 80 characters' });
      return;
    }

    const client = await clientPromise;
    const db = client.db('blogstandard');

    // Taken before the AI is asked, and given back if the post can't be made.
    const userProfile = await takeToken(db, user.sub);

    if (!userProfile) {
      res.status(403).json({ error: 'You have no tokens left' });
      return;
    }
    returnToken = () => giveTokenBack(db, user.sub);

    const config = new Configuration({
      apiKey: process.env.OPENAI_API_KEY,
      // Only set for the browser test. Without it, OpenAI's own address is used.
      basePath: process.env.OPENAI_BASE_URL,
    });

    const openai = new OpenAIApi(config);

    const response = await openai.createChatCompletion({
      model: aiModel,
      messages: [
        {
          role: 'system',
          content:
            'You are an SEO friendly blog post generator called BlogStandard. You are designed to output markdown without frontmatter.',
        },
        {
          role: 'user',
          content: `
          Generate me a long and detailed seo friendly blog post on the following topic delimited by triple hyphens:
          ---
          ${topic}
          ---
          Targeting the following comma separated keywords delimited by triple hyphens:
          ---
          ${keywords}
          ---
        `,
        },
      ],
    });

    const postContent = response.data.choices[0]?.message?.content;

    if (!postContent) {
      throw new Error('The AI returned no post');
    }

    const seoResponse = await openai.createChatCompletion({
      model: aiModel,
      messages: [
        {
          role: 'system',
          content:
            'You are an SEO friendly blog post generator called BlogStandard. You are designed to output JSON. Do not include HTML tags in your output',
        },
        {
          role: 'user',
          content: `
            Generate an SEO friendly title and SEO friendly meta description for the following blog post.
            ${postContent}
            ---
            The output JSON must be in the following format:
            {
              "title": "example title",
              "metaDescription": "example meta description"
            }
          `,
        },
      ],
      response_format: { type: 'json_object' },
    });

    const { title, metaDescription } =
      JSON.parse(seoResponse.data.choices[0]?.message?.content) || {};

    const post = await db.collection('posts').insertOne({
      postContent,
      title,
      metaDescription,
      topic,
      keywords,
      userId: userProfile._id,
      created: new Date(),
    });
    // The post is saved, so the token is used.
    returnToken = undefined;

    console.log('POST: ', post);

    res.status(200).json({ postId: post.insertedId });
  } catch (error) {
    try {
      await returnToken?.();
    } catch (returnError) {
      console.error('A token could not be given back:', returnError.message);
    }
    console.error(error.response?.data ?? error.message);
    res.status(500).json({ error: error.response?.data ?? error.message });
  }
});
