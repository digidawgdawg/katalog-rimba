import { forwardRsvpRequest } from '../../../../../../../_shared/lib/laravel-invitation.mjs';

export async function POST(request: Request): Promise<Response> {
  return forwardRsvpRequest(request);
}
