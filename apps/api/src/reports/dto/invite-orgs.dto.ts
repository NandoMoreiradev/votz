import { ApiProperty } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import { ArrayMaxSize, ArrayMinSize, IsArray, IsIn, IsUUID, ValidateNested } from 'class-validator'
import { REPORT_MAX_INVITATIONS } from '@votz/shared-types'

export class InvitedOrgDto {
  @ApiProperty({ enum: ['POLITICIAN', 'ENTITY'] })
  @IsIn(['POLITICIAN', 'ENTITY'])
  orgType!: 'POLITICIAN' | 'ENTITY'

  @ApiProperty()
  @IsUUID()
  orgId!: string
}

export class InviteOrgsDto {
  @ApiProperty({ type: [InvitedOrgDto], description: `Políticos ou entidades convocados (máx. ${REPORT_MAX_INVITATIONS} por relato)` })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(REPORT_MAX_INVITATIONS)
  @ValidateNested({ each: true })
  @Type(() => InvitedOrgDto)
  invitedOrgs!: InvitedOrgDto[]
}
