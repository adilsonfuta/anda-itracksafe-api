import { ConfigService } from '@nestjs/config';
import {WinstonModule} from 'nest-winston';
import * as winston from 'winston';
import 'winston-daily-rotate-file';

const logDir = 'logs';
const configVar = new ConfigService();

const transport = new winston.transports.DailyRotateFile({
    filename: `${logDir}/application-%DATE%.log`,
    datePattern: 'YYYY-MM-DD',
    zippedArchive: true, 
    maxSize:'30m',
    maxFiles:'30d',
    format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.json(),
    ),
});

export const LoggerConfig = WinstonModule.forRoot({

    level: configVar.get('LOG_LEVEL') || 'info',
    format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.errors({stack: true}),
        winston.format.splat(),
        winston.format.json(),
    ), 
    transports: [
        transport,
        new winston.transports.Console({
              format: winston.format.combine(
                winston.format.colorize(),
                winston.format.simple(),
            )
        })
    ]



})