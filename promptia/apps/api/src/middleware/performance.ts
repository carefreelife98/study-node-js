import { Request, Response, NextFunction, RequestHandler } from 'express';
import responseTime from 'response-time';

/**
 * 응답 시간 측정 및 헤더 추가
 * X-Response-Time 헤더로 응답 시간 제공
 */
export const performanceMonitor: RequestHandler = responseTime((req: Request, res: Response, time: number) => {
  // 느린 요청 경고 (1초 이상)
  if (time > 1000) {
    console.warn(`⚠️  Slow request: ${req.method} ${req.path} - ${time.toFixed(2)}ms`);
  }
  
  // 매우 느린 요청 에러 로그 (5초 이상)
  if (time > 5000) {
    console.error(`🐌 Very slow request: ${req.method} ${req.path} - ${time.toFixed(2)}ms`, {
      query: req.query,
      body: req.body,
    });
  }
});

/**
 * 메모리 기반 간단한 응답 캐시
 * 동일한 요청에 대한 응답을 캐시하여 성능 향상
 */
interface CacheEntry {
  body: string;
  headers: Record<string, string>;
  timestamp: number;
}

const cache = new Map<string, CacheEntry>();
const DEFAULT_CACHE_TTL = 60 * 1000; // 1분

export function responseCache(ttl: number = DEFAULT_CACHE_TTL) {
  return (req: Request, res: Response, next: NextFunction) => {
    // GET 요청만 캐싱
    if (req.method !== 'GET' && req.method !== 'POST') {
      return next();
    }

    const cacheKey = `${req.method}:${req.originalUrl}`;
    const cached = cache.get(cacheKey);

    // 캐시가 유효한 경우
    if (cached && Date.now() - cached.timestamp < ttl) {
      console.log(`📦 Cache hit: ${cacheKey}`);
      
      // 캐시된 헤더 설정
      Object.entries(cached.headers).forEach(([key, value]) => {
        res.setHeader(key, value);
      });
      
      res.setHeader('X-Cache', 'HIT');
      return res.send(cached.body);
    }

    // 응답 캡처
    const originalSend = res.send;
    res.send = function (body) {
      // 성공 응답만 캐싱 (200-299)
      if (res.statusCode >= 200 && res.statusCode < 300) {
        cache.set(cacheKey, {
          body: typeof body === 'string' ? body : JSON.stringify(body),
          headers: {
            'Content-Type': res.getHeader('Content-Type') as string || 'application/json',
          },
          timestamp: Date.now(),
        });
        
        console.log(`💾 Cache miss: ${cacheKey} - cached`);
      }
      
      res.setHeader('X-Cache', 'MISS');
      return originalSend.call(this, body);
    };

    next();
  };
}

/**
 * 캐시 정리 - 주기적으로 오래된 캐시 항목 제거
 */
setInterval(() => {
  const now = Date.now();
  let removedCount = 0;
  
  for (const [key, entry] of cache.entries()) {
    if (now - entry.timestamp > DEFAULT_CACHE_TTL) {
      cache.delete(key);
      removedCount++;
    }
  }
  
  if (removedCount > 0) {
    console.log(`🧹 Cache cleanup: removed ${removedCount} expired entries`);
  }
}, 5 * 60 * 1000); // 5분마다 실행

/**
 * 캐시 무효화
 */
export function clearCache(pattern?: string) {
  if (pattern) {
    const regex = new RegExp(pattern);
    let removedCount = 0;
    
    for (const key of cache.keys()) {
      if (regex.test(key)) {
        cache.delete(key);
        removedCount++;
      }
    }
    
    console.log(`🧹 Cache cleared: ${removedCount} entries matching "${pattern}"`);
  } else {
    const size = cache.size;
    cache.clear();
    console.log(`🧹 Cache cleared: ${size} entries`);
  }
}

/**
 * 스트리밍 응답 헬퍼
 * 큰 데이터를 청크로 나눠서 전송
 */
export function streamResponse(
  res: Response,
  data: string,
  chunkSize: number = 1024
) {
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Transfer-Encoding', 'chunked');
  
  let offset = 0;
  
  const sendChunk = () => {
    if (offset >= data.length) {
      res.end();
      return;
    }
    
    const chunk = data.slice(offset, offset + chunkSize);
    offset += chunkSize;
    
    res.write(chunk, (err) => {
      if (err) {
        console.error('스트림 전송 오류:', err);
        res.end();
        return;
      }
      
      // 다음 청크를 비동기로 전송 (백프레셔 고려)
      setImmediate(sendChunk);
    });
  };
  
  sendChunk();
}

/**
 * 성능 메트릭 수집
 */
interface PerformanceMetric {
  endpoint: string;
  method: string;
  avgResponseTime: number;
  requestCount: number;
  errorCount: number;
}

const metrics = new Map<string, PerformanceMetric>();

export function collectMetrics(req: Request, res: Response, next: NextFunction) {
  const key = `${req.method}:${req.route?.path || req.path}`;
  const startTime = Date.now();
  
  res.on('finish', () => {
    const responseTime = Date.now() - startTime;
    const metric = metrics.get(key) || {
      endpoint: req.route?.path || req.path,
      method: req.method,
      avgResponseTime: 0,
      requestCount: 0,
      errorCount: 0,
    };
    
    // 평균 응답 시간 계산 (이동 평균)
    metric.avgResponseTime = 
      (metric.avgResponseTime * metric.requestCount + responseTime) / 
      (metric.requestCount + 1);
    
    metric.requestCount++;
    
    if (res.statusCode >= 400) {
      metric.errorCount++;
    }
    
    metrics.set(key, metric);
  });
  
  next();
}

/**
 * 메트릭 조회
 */
export function getMetrics(): PerformanceMetric[] {
  return Array.from(metrics.values()).sort((a, b) => 
    b.requestCount - a.requestCount
  );
}

