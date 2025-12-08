import { Request, Response, NextFunction } from 'express';
import rateLimit from 'express-rate-limit';

/**
 * Rate Limiting 미들웨어
 * IP당 요청 횟수를 제한하여 DDoS 공격 방지
 */
export const rateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15분
  max: 100, // 15분당 최대 100개 요청
  message: {
    success: false,
    error: '너무 많은 요청이 발생했습니다. 잠시 후 다시 시도해주세요.',
  },
  standardHeaders: true, // `RateLimit-*` 헤더 반환
  legacyHeaders: false, // `X-RateLimit-*` 헤더 비활성화
  // 특정 경로에 대한 커스텀 키 생성
  keyGenerator: (req: Request) => {
    return req.ip || req.headers['x-forwarded-for'] as string || 'unknown';
  },
  // 요청이 제한될 때 호출되는 핸들러
  handler: (req, res) => {
    console.warn(`Rate limit exceeded for IP: ${req.ip}`);
    res.status(429).json({
      success: false,
      error: '요청 제한 초과',
      message: '너무 많은 요청이 발생했습니다. 15분 후 다시 시도해주세요.',
      retryAfter: '15분',
    });
  },
});

/**
 * API 엔드포인트용 더 엄격한 Rate Limiting
 */
export const apiRateLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1분
  max: 10, // 1분당 최대 10개 요청
  message: {
    success: false,
    error: 'API 요청 제한 초과',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Request Timeout 미들웨어
 * 요청이 너무 오래 걸리면 자동으로 종료
 */
export function requestTimeout(timeoutMs: number = 30000) {
  return (req: Request, res: Response, next: NextFunction) => {
    // 타임아웃 설정
    const timeout = setTimeout(() => {
      if (!res.headersSent) {
        res.status(408).json({
          success: false,
          error: '요청 시간 초과',
          message: '요청 처리 시간이 너무 오래 걸렸습니다.',
        });
      }
    }, timeoutMs);

    // 응답이 완료되면 타임아웃 클리어
    res.on('finish', () => {
      clearTimeout(timeout);
    });

    // 요청이 중단되면 타임아웃 클리어
    req.on('close', () => {
      clearTimeout(timeout);
    });

    next();
  };
}

/**
 * ETag 기반 캐시 검증 미들웨어
 * 클라이언트가 이미 최신 데이터를 가지고 있으면 304 Not Modified 응답
 */
export function etagMiddleware(req: Request, res: Response, next: NextFunction) {
  const originalSend = res.send;

  res.send = function (body) {
    // GET, HEAD 요청에만 ETag 적용
    if (req.method === 'GET' || req.method === 'HEAD') {
      // 간단한 해시 기반 ETag 생성
      const etag = generateETag(body);
      res.setHeader('ETag', etag);

      // If-None-Match 헤더 확인
      const clientETag = req.headers['if-none-match'];
      if (clientETag === etag) {
        res.status(304).end();
        return res;
      }
    }

    return originalSend.call(this, body);
  };

  next();
}

/**
 * CORS Preflight 캐싱
 * OPTIONS 요청에 대한 응답을 캐시하여 성능 향상
 */
export function corsPreflightCache(req: Request, res: Response, next: NextFunction) {
  if (req.method === 'OPTIONS') {
    // Preflight 요청 결과를 24시간 캐시
    res.setHeader('Access-Control-Max-Age', '86400');
  }
  next();
}

/**
 * 요청 크기 제한 미들웨어
 */
export function requestSizeLimit(maxSize: number = 1024 * 1024) {
  return (req: Request, res: Response, next: NextFunction) => {
    const contentLength = parseInt(req.headers['content-length'] || '0', 10);
    
    if (contentLength > maxSize) {
      return res.status(413).json({
        success: false,
        error: '요청 본문이 너무 큽니다',
        message: `최대 ${maxSize / 1024 / 1024}MB까지 허용됩니다.`,
      });
    }
    
    next();
  };
}

/**
 * 헬스체크 캐싱
 * 헬스체크 응답을 메모리에 캐시하여 불필요한 재계산 방지
 */
let healthCheckCacheData: {
  data: unknown;
  timestamp: number;
} | null = null;

const HEALTH_CHECK_CACHE_TTL = 5000; // 5초

export function healthCheckCache(getData: () => unknown) {
  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    
    // 캐시가 유효한 경우
    if (healthCheckCacheData && now - healthCheckCacheData.timestamp < HEALTH_CHECK_CACHE_TTL) {
      return res.json(healthCheckCacheData.data);
    }
    
    // 캐시 갱신
    const data = getData();
    healthCheckCacheData = {
      data,
      timestamp: now,
    };
    
    res.json(data);
  };
}

// 헬퍼 함수들

/**
 * 간단한 ETag 생성 (해시 기반)
 */
function generateETag(body: unknown): string {
  const str = typeof body === 'string' ? body : JSON.stringify(body);
  let hash = 0;
  
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // 32비트 정수로 변환
  }
  
  return `"${Math.abs(hash).toString(36)}"`;
}

/**
 * IP 주소 추출 (프록시 고려)
 */
export function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  
  if (forwarded) {
    const ips = Array.isArray(forwarded) ? forwarded[0] : forwarded;
    return ips.split(',')[0].trim();
  }
  
  return req.ip || req.socket.remoteAddress || 'unknown';
}

