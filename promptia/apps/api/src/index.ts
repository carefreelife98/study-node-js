import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import dotenv from 'dotenv';
import { promptRouter } from './routes/prompt';
import { requestLogger, errorHandler, responseWrapper } from './middleware/validation';
import { 
  rateLimiter, 
  apiRateLimiter, 
  requestTimeout, 
  etagMiddleware, 
  corsPreflightCache,
  healthCheckCache,
} from './middleware/security';
import { 
  performanceMonitor, 
  responseCache, 
  collectMetrics, 
  getMetrics 
} from './middleware/performance';

// 환경 변수 로드
dotenv.config({ path: '../../.env' });

const app: express.Application = express();
const PORT = process.env.API_PORT || 4000;

// ============================================
// 보안 미들웨어
// ============================================

// Helmet - HTTP 보안 헤더 설정
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https:'],
    },
  },
  hsts: {
    maxAge: 31536000, // 1년
    includeSubDomains: true,
    preload: true,
  },
}));

// Compression - Gzip 압축으로 응답 크기 축소
app.use(compression({
  filter: (req, res) => {
    // 이미 압축된 응답은 스킵
    if (req.headers['x-no-compression']) {
      return false;
    }
    return compression.filter(req, res);
  },
  level: 6, // 압축 레벨 (1-9, 6이 기본값)
  threshold: 1024, // 1KB 이상만 압축
}));

// Rate Limiting - 전역 요청 제한
app.use(rateLimiter);

// CORS 설정
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID'],
    credentials: true,
    maxAge: 86400, // Preflight 캐시 24시간
  })
);

// CORS Preflight 캐싱
app.use(corsPreflightCache);

// ============================================
// 성능 미들웨어
// ============================================

// 응답 캐싱
app.use(responseCache());

// 응답 시간 측정
app.use(performanceMonitor);

// 메트릭 수집
app.use(collectMetrics);

// ETag 지원
app.use(etagMiddleware);

// ============================================
// 요청 처리 미들웨어
// ============================================

// 본문 파싱
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// 요청 타임아웃 (30초)
app.use(requestTimeout(30000));

// 요청 로깅
app.use(requestLogger);

// 일관된 형식을 위한 응답 래퍼
app.use(responseWrapper);

// ============================================
// 라우트
// ============================================

// 헬스 체크 엔드포인트 (캐싱 적용)
app.get('/health', healthCheckCache(() => ({
  status: 'ok',
  timestamp: new Date().toISOString(),
  version: process.env.npm_package_version || '1.0.0',
  env: process.env.NODE_ENV || 'development',
  uptime: process.uptime(),
  memory: {
    used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
    total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024),
    unit: 'MB',
  },
})));

// 메트릭 엔드포인트 (개발 환경에서만)
if (process.env.NODE_ENV === 'development') {
  app.get('/metrics', (req, res) => {
    res.json({
      success: true,
      metrics: getMetrics(),
      timestamp: new Date().toISOString(),
    });
  });
}

// API 라우트 (더 엄격한 Rate Limiting 적용)
app.use('/api/prompt', apiRateLimiter, promptRouter);

// 404 핸들러
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Not Found',
    message: `Cannot ${req.method} ${req.path}`,
  });
});

// ============================================
// 글로벌 에러 핸들러
// ============================================
app.use(errorHandler);

// ============================================
// Graceful Shutdown
// ============================================
let server: ReturnType<typeof app.listen>;

function gracefulShutdown(signal: string) {
  console.log(`\n${signal} 신호를 받았습니다. Graceful shutdown 시작...`);
  
  server.close(() => {
    console.log('✅ 서버가 정상적으로 종료되었습니다.');
    process.exit(0);
  });
  
  // 30초 후 강제 종료
  setTimeout(() => {
    console.error('⚠️  Graceful shutdown 시간 초과. 강제 종료합니다.');
    process.exit(1);
  }, 30000);
}

// 시그널 핸들러 등록
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// 처리되지 않은 예외 처리
process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
  gracefulShutdown('UNCAUGHT_EXCEPTION');
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
});

// ============================================
// 서버 시작
// ============================================
server = app.listen(PORT, () => {
  console.log('');
  console.log('🚀 =========================================');
  console.log(`   Promptia API Server`);
  console.log('   =========================================');
  console.log(`   📍 URL: http://localhost:${PORT}`);
  console.log(`   🔑 OpenAI: ${process.env.OPENAI_API_KEY ? '✅ 설정됨' : '❌ 미설정'}`);
  console.log(`   🌍 ENV: ${process.env.NODE_ENV || 'development'}`);
  console.log(`   🛡️  Security: Helmet, Rate Limit, CORS`);
  console.log(`   ⚡ Performance: Compression, Caching, ETag`);
  console.log(`   📊 Metrics: /metrics (dev only)`);
  console.log('   =========================================');
  console.log('');
});

export default app;
