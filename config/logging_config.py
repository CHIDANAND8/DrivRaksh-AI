"""
Centralized logging configuration for DrivRaksh AI using Loguru and standard logging.
Provides structured format, rotation, and consistent visual logs across all services.
"""

import sys
import os
from loguru import logger
from config.settings import settings

LOG_FORMAT = (
    "<green>{time:YYYY-MM-DD HH:mm:ss.SSS}</green> | "
    "<level>{level: <8}</level> | "
    "<cyan>{name}</cyan>:<cyan>{function}</cyan>:<cyan>{line}</cyan> - "
    "<level>{message}</level>"
)


def setup_logger():
    """Configures centralized logging for console and optional file rotation."""
    logger.remove()
    
    # Add stdout handler
    logger.add(
        sys.stdout,
        format=LOG_FORMAT,
        level=settings.LOG_LEVEL.upper(),
        colorize=True
    )
    
    # Add rotating file handler
    logs_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), "logs")
    os.makedirs(logs_dir, exist_ok=True)
    
    logger.add(
        os.path.join(logs_dir, "drivraksh_{time:YYYY-MM-DD}.log"),
        format="{time:YYYY-MM-DD HH:mm:ss.SSS} | {level: <8} | {name}:{function}:{line} - {message}",
        level=settings.LOG_LEVEL.upper(),
        rotation="10 MB",
        retention="7 days",
        compression="zip"
    )
    
    return logger


app_logger = setup_logger()
