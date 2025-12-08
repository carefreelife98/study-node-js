import { Request, Response, NextFunction } from 'express';
import { z, ZodSchema, ZodError } from 'zod';

/**
 * Validation 미들웨어 팩토리
 * Zod 스키마에 대해 요청 본문을 검증하는 미들웨어 생성
 */
export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      const validated = schema.parse(req.body);
      req.body = validated; // 검증된 데이터로 교체
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({
          success: false,
          error: '유효성 검증 실패',
          details: error.errors.map((e) => ({
            field: e.path.join('.'),
            message: e.message,
          })),
        });
      }
      next(error);
    }
  };
}

/**
 * 요청/응답 로깅 미들웨어
 */
export function requestLogger(req: Request, res: Response, next: NextFunction) {
  const start = Date.now();
  const requestId = generateRequestId();

  // 요청 ID 추가
  req.headers['x-request-id'] = requestId;

  // 요청 로깅
  console.log(`[${requestId}] → ${req.method} ${req.path}`, {
    body: sanitizeBody(req.body),
    query: req.query,
  });

  // 응답 캡처
  const originalSend = res.send;
  res.send = function (body) {
    const duration = Date.now() - start;
    const statusCode = res.statusCode;

    console.log(`[${requestId}] ← ${statusCode} (${duration}ms)`, {
      success: statusCode < 400,
    });

    return originalSend.call(this, body);
  };

  next();
}

/**
 * 에러 핸들링 미들웨어
 */
export function errorHandler(err: Error, req: Request, res: Response, next: NextFunction) {
  console.error('처리되지 않은 에러:', err);

  res.status(500).json({
    success: false,
    error: '내부 서버 오류',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined,
  });
}

/**
 * 응답 래퍼 미들웨어 - 일관된 응답 형식 보장
 */
export function responseWrapper(req: Request, res: Response, next: NextFunction) {
  const originalJson = res.json;

  res.json = function (body) {
    // 응답에 이미 success 필드가 있으면 그대로 전달
    if (body && typeof body === 'object' && 'success' in body) {
      return originalJson.call(this, body);
    }

    // success 필드로 응답 래핑
    const wrapped = {
      success: true,
      data: body,
      timestamp: new Date().toISOString(),
    };

    return originalJson.call(this, wrapped);
  };

  next();
}

// 헬퍼 함수들
function generateRequestId(): string {
  return `req_${Date.now().toString(36)}_${Math.random().toString(36).substr(2, 9)}`;
}

function sanitizeBody(body: Record<string, unknown>): Record<string, unknown> {
  if (!body || typeof body !== 'object') return body;

  const sanitized = { ...body };
  const sensitiveFields = ['password', 'token', 'apiKey', 'secret'];

  for (const field of sensitiveFields) {
    if (field in sanitized) {
      sanitized[field] = '[REDACTED]';
    }
  }

  return sanitized;
}
