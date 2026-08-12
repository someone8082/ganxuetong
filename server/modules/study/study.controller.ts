import { Body, Controller, Get, Param, Patch } from '@nestjs/common';
import { StudyService, type InsightRange } from './study.service';

@Controller('api/study')
export class StudyController {
  constructor(private readonly study: StudyService) {}

  @Get('state')
  state() {
    return this.study.getState();
  }

  @Patch('state')
  update(@Body() patch: Parameters<StudyService['patchState']>[0]) {
    return this.study.patchState(patch);
  }

  @Get('insights/:range')
  insights(@Param('range') range: InsightRange) {
    return this.study.insights(['week', 'month', 'all'].includes(range) ? range : 'week');
  }
}
