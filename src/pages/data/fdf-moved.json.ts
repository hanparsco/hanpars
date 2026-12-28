import type { APIRoute } from 'astro';
import { movedExceptions } from '../../data/medicines';
export const GET: APIRoute = () => new Response(JSON.stringify(movedExceptions()), { headers: { 'Content-Type': 'application/json' } });
