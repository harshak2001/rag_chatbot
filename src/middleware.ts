import { clerkMiddleware, createRouteMatcher} from '@clerk/nextjs/server';

/**
 * Matches public routes that don't require authentication.
 * Includes the home page, sign-in page with any sub-routes, and sign-up page with any sub-routes.
 * The `.*` regex pattern matches zero or more of any character, allowing for nested routes like `/sign-in/callback` or `/sign-up/verify`.
 */
const isPublicRoute = createRouteMatcher(["/","/sign-in(.*)","/sign-up(.*)"]);

export default clerkMiddleware(async (auth,req)=>{
  // If the request is for a public route, allow it without authentication
  if(!isPublicRoute(req)){
    // For protected routes, ensure the user is authenticated
    await auth.protect(); 
  }
});

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // Always run for API routes
    '/(api|trpc)(.*)',
  ],
};