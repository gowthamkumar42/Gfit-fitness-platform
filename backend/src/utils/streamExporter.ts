import { Readable, Transform, pipeline } from 'node:stream';
import { Response } from 'express';

export interface WorkoutStreamData {
  id: string;
  workoutDate: Date | string;
  durationMinutes: number;
  caloriesBurned?: number | null;
  notes?: string | null;
}

/**
 * Creates a Readable stream from an array of logs/data chunks.
 * Demonstrates Node.js Stream internals, Chunking, and Buffer allocation.
 */
export class ArrayReadableStream extends Readable {
  private data: WorkoutStreamData[];
  private index: number = 0;

  constructor(data: WorkoutStreamData[]) {
    super({ objectMode: true });
    this.data = data;
  }

  _read(): void {
    if (this.index < this.data.length) {
      const chunk = this.data[this.index++];
      this.push(chunk);
    } else {
      this.push(null); // End of stream signal
    }
  }
}

/**
 * Transform Stream converting JS Objects to CSV line Buffers.
 * Demonstrates Buffer creation & Stream Transformation.
 */
export class CsvTransformStream extends Transform {
  private headerWritten = false;

  constructor() {
    super({ objectMode: true });
  }

  _transform(chunk: WorkoutStreamData, encoding: string, callback: () => void): void {
    if (!this.headerWritten) {
      const header = 'Log ID,Date,Duration (Mins),Calories Burned,Notes\n';
      this.push(Buffer.from(header, 'utf-8'));
      this.headerWritten = true;
    }

    const dateStr = chunk.workoutDate ? new Date(chunk.workoutDate).toISOString().split('T')[0] : '';
    const calories = chunk.caloriesBurned ?? 0;
    const notes = (chunk.notes || '').replace(/"/g, '""').replace(/\r?\n/g, ' ');

    const csvRow = `${chunk.id},${dateStr},${chunk.durationMinutes},${calories},"${notes}"\n`;
    
    // Allocate Buffer explicitly to demonstrate Node.js Buffer manipulation
    const buffer = Buffer.from(csvRow, 'utf-8');
    this.push(buffer);
    callback();
  }
}

/**
 * Helper to pipe stream to Express response with manual Backpressure handling.
 */
export const streamCsvToResponse = (
  data: WorkoutStreamData[],
  res: Response,
  filename: string = 'workout_logs.csv'
): Promise<void> => {
  return new Promise((resolve, reject) => {
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    const readable = new ArrayReadableStream(data);
    const transform = new CsvTransformStream();

    pipeline(readable, transform, res, (err) => {
      if (err) {
        console.error('❌ Stream pipeline failed:', err);
        if (!res.headersSent) {
          res.status(500).json({ error: 'Stream processing error' });
        }
        reject(err);
      } else {
        console.log('✅ Stream pipeline completed successfully with backpressure handling');
        resolve();
      }
    });
  });
};
