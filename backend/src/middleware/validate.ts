import { Request, Response, NextFunction } from 'express';
import { validationResult } from 'express-validator';
import { AnyZodObject, ZodError, ZodIssue } from 'zod';

/**
 * Universal Validation Middleware supporting both Zod schemas and legacy express-validator arrays.
 */
export const validate = (schemaOrReq?: any, res?: Response, next?: NextFunction) => {
  // Case 1: Called as express-validator middleware directly (req, res, next)
  if (schemaOrReq && schemaOrReq.headers && res && next) {
    const errors = validationResult(schemaOrReq);
    if (!errors.isEmpty()) {
      res.status(400).json({ error: errors.array()[0].msg, details: errors.array() });
      return;
    }
    return next();
  }

  // Case 2: Called as Zod schema factory validate(zodSchema)
  const zodSchema = schemaOrReq as AnyZodObject;
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    if (zodSchema && typeof zodSchema.parseAsync === 'function') {
      try {
        await zodSchema.parseAsync({
          body: req.body,
          query: req.query,
          params: req.params,
        });
        return next();
      } catch (error: unknown) {
        if (error instanceof ZodError) {
          const formattedErrors = error.errors.map((err: ZodIssue) => ({
            field: err.path.join('.'),
            message: err.message,
          }));
          res.status(400).json({
            error: formattedErrors[0]?.message || 'Validation failed',
            details: formattedErrors,
          });
          return;
        }
        return next(error);
      }
    }

    // Fallback: express-validator check on req
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ error: errors.array()[0].msg, details: errors.array() });
      return;
    }
    return next();
  };
};
