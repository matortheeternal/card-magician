import PowerRule from './rules/PowerRule.js';
import ToughnessRule from './rules/ToughnessRule.js';
import { FourPowerRule, FivePowerRule } from './rules/PowerThresholdRule.js';
import AbilityRule from './rules/AbilityRule.js';
import KeywordCounterRule from './rules/KeywordCounterRule.js';
import EntersDisabledRule from './rules/EntersDisabledRule.js';
import CrewRule from './rules/CrewRule.js';
import PlayerDamageRule from './rules/PlayerDamageRule.js';
import CardDrawRule from './rules/CardDrawRule.js';
import ManaRule from './rules/ManaRule.js';
import TempoRule from './rules/TempoRule.js';
import RepeatableAbilityRule from './rules/RepeatableAbilityRule.js';
import ModalRule from './rules/ModalRule.js';
import LastingEffectRule from './rules/LastingEffectRule.js';
import MassEffectRule from './rules/MassEffectRule.js';
import LibrarySearchRule from './rules/LibrarySearchRule.js';

export const CREATURE_POINT_RULES = [
    PowerRule,
    ToughnessRule,
    FourPowerRule,
    FivePowerRule,
    AbilityRule,
    KeywordCounterRule,
    PlayerDamageRule,
    CardDrawRule,
    ManaRule,
    TempoRule,
    RepeatableAbilityRule,
    ModalRule,
    LastingEffectRule,
    MassEffectRule,
    LibrarySearchRule,
    EntersDisabledRule,
    CrewRule
];
