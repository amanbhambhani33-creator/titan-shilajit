import app from '../server';

export const config = {
  api: {
    bodyParser: false,
    externalResolver: true,
  },
};

export default function handler(req: any, res: any) {
  // Ensure route reaches /api/create-order and let Express buildCorsMiddleware enforce CORS
  req.url = '/api/create-order';
  return app(req, res);
}
