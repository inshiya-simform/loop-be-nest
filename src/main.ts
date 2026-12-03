import { ConsoleLogger, StandardSchemaValidationPipe, VersioningType } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import type { NestExpressApplication } from '@nestjs/platform-express'
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger'
import helmet from 'helmet'

import { AppModule } from './app.module.js'
import { AppConfigService } from './config/app-config.service.js'

const isProduction = process.env.NODE_ENV === 'production'

const app = await NestFactory.create<NestExpressApplication>(AppModule, {
  logger: new ConsoleLogger({
    json: isProduction,
    logLevels: isProduction ? ['log', 'warn', 'error', 'fatal'] : undefined,
    redact: ['password', 'authorization', 'code', 'token'],
  }),
})
const config = app.get(AppConfigService)

// Routes: /api/v1/<feature>. Health probes stay at /health and /ready.
app.setGlobalPrefix('api', { exclude: ['health', 'ready'] })
app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' })

app.use(helmet())
app.enableCors({ origin: config.get('CORS_ORIGINS'), credentials: true })
app.set('trust proxy', 1)

// Validates every @Body/@Query/@Param that declares `{ schema }` (zod).
app.useGlobalPipes(new StandardSchemaValidationPipe())

app.enableShutdownHooks()

if (!config.isProduction) {
  const document = new DocumentBuilder()
    .setTitle('Loop API')
    .setDescription('Backend for the Loop short-video app')
    .setVersion('1.0')
    .addBearerAuth()
    .build()
  SwaggerModule.setup('docs', app, () => SwaggerModule.createDocument(app, document))
}

await app.listen(config.get('PORT'), '0.0.0.0')
