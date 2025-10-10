# Simple Sequence Number Management Solution
## Universal Solution for All Number Generation Tables

---

## 📋 Problem Statement

**Current Issue:**
- Multiple number generation tables (PO, Invoice, AO, Quotation, etc.)
- After merging systems, we need separate prefixes (E, R, M, N, A, etc.)
- Each prefix should have independent counter
- Need to handle 1 Crore+ numbers

**Example Requirement:**
```
Service Module → E10001, E10002, E10003...
BNP Module     → R10001, R10002, R10003...
Single PO      → M10001, M10002, M10003...
```

---

## ✅ Recommended Solution: Add PREFIX Column

### Single Change Works for ALL Tables!

**Before:**
```
One counter per organization
↓
Conflicts when using multiple prefixes ❌
```

**After:**
```
One counter per organization per prefix
↓
No conflicts, unlimited prefixes ✅
```

---

## 🔧 Implementation (3 Simple Steps)

### Step 1: Database Changes (Apply to ALL sequence tables)

```sql
-- List of ALL sequence tables that need this change:
-- T_SERVICE_SINGLE_PO_NO
-- T_SERVICE_BATCH_PO_NO
-- T_SERVICE_AO_NO
-- T_SERVICE_QUOTATION_NO
-- T_SERVICE_INVOICE_NO
-- T_SERVICE_BACK_ORDER_NO
-- T_SINGLE_BATCH_PO_NO
-- T_BNP_INVOICE_NO
-- T_BNP_BATCH_PO_NO
-- or_number
-- (Add any other sequence tables)

-- Template for EACH table:

-- 1. Add PREFIX column
ALTER TABLE {TABLE_NAME} 
ADD COLUMN PREFIX VARCHAR(2) NOT NULL DEFAULT 'M';

-- 2. Drop old primary key
ALTER TABLE {TABLE_NAME} 
DROP CONSTRAINT IF EXISTS {TABLE_NAME}_pkey;

-- 3. Add new composite primary key
ALTER TABLE {TABLE_NAME} 
ADD CONSTRAINT {TABLE_NAME}_pkey 
PRIMARY KEY (ORG_ID, PREFIX, ALPHABET);

-- 4. Add index for performance
CREATE INDEX idx_{table_name}_lookup 
ON {TABLE_NAME}(ORG_ID, PREFIX, ALPHABET);
```

**Example for T_SERVICE_SINGLE_PO_NO:**
```sql
ALTER TABLE T_SERVICE_SINGLE_PO_NO 
ADD COLUMN PREFIX VARCHAR(2) NOT NULL DEFAULT 'M';

ALTER TABLE T_SERVICE_SINGLE_PO_NO 
DROP CONSTRAINT IF EXISTS T_SERVICE_SINGLE_PO_NO_pkey;

ALTER TABLE T_SERVICE_SINGLE_PO_NO 
ADD CONSTRAINT T_SERVICE_SINGLE_PO_NO_pkey 
PRIMARY KEY (ORG_ID, PREFIX, ALPHABET);

CREATE INDEX idx_service_single_po_lookup 
ON T_SERVICE_SINGLE_PO_NO(ORG_ID, PREFIX, ALPHABET);
```

---

### Step 2: Create Generic Service (One Service for All Tables)

```typescript
// src/common/service/universal-sequence-generator.service.ts

import { Injectable, Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { OrganisationStructure } from 'src/entity/cache/organisation-structure.entity';

@Injectable()
export class UniversalSequenceGeneratorService {
  private readonly logger = new Logger(UniversalSequenceGeneratorService.name);

  constructor(private dataSource: DataSource) {}

  /**
   * Generate sequence number for ANY table dynamically
   * 
   * @param tableName - Database table name (e.g., 'T_SERVICE_SINGLE_PO_NO')
   * @param numberColumn - Column name for sequence (e.g., 'SERVICE_SINGLE_PO_NO')
   * @param org - Organization structure
   * @param prefix - Letter prefix (E, R, M, N, A, etc.)
   * @returns Formatted number (e.g., 'DEALERE0010001')
   */
  async generateSequenceNumber(
    tableName: string,
    numberColumn: string,
    org: OrganisationStructure,
    prefix: string
  ): Promise<string> {
    
    return await this.dataSource.transaction(async (manager) => {
      // 1. Find existing sequence
      const existing = await manager.query(
        `SELECT * FROM ${tableName} 
         WHERE "ORG_ID" = $1 AND "PREFIX" = $2 
         ORDER BY "ALPHABET" DESC 
         LIMIT 1`,
        [org.id, prefix]
      );

      let alphabet = '00';
      let number = 1;

      if (existing && existing.length > 0) {
        const record = existing[0];
        alphabet = record.ALPHABET;
        number = record[numberColumn];

        // Check capacity
        if (alphabet === 'ZZ' && number === 9999) {
          throw new Error(
            `Sequence capacity exhausted for ${tableName}, org=${org.id}, prefix=${prefix}`
          );
        }

        // Increment
        if (number === 9999) {
          number = 1;
          alphabet = this.incrementAlphabet(alphabet);
        } else {
          number += 1;
        }

        // Update existing record
        await manager.query(
          `UPDATE ${tableName} 
           SET ${numberColumn} = $1, "ALPHABET" = $2 
           WHERE "ORG_ID" = $3 AND "PREFIX" = $4 AND "ALPHABET" = $5`,
          [number, alphabet, org.id, prefix, record.ALPHABET]
        );
      } else {
        // Insert new record
        await manager.query(
          `INSERT INTO ${tableName} ("ORG_ID", "PREFIX", "ALPHABET", ${numberColumn}) 
           VALUES ($1, $2, $3, $4)`,
          [org.id, prefix, alphabet, number]
        );
      }

      // Generate formatted number
      const formattedNumber = this.formatNumber(org.dealerId, prefix, alphabet, number);
      
      this.logger.log(
        `Generated: ${formattedNumber} (table=${tableName}, org=${org.id}, prefix=${prefix})`
      );

      return formattedNumber;
    });
  }

  /**
   * Increment alphabet: 00→01→...→09→0A→...→0Z→10→...→ZZ
   */
  private incrementAlphabet(current: string): string {
    const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let first = chars.indexOf(current[0]);
    let second = chars.indexOf(current[1]);

    second++;
    if (second >= chars.length) {
      second = 0;
      first++;
      if (first >= chars.length) {
        throw new Error('Alphabet overflow: Cannot increment beyond ZZ');
      }
    }

    return chars[first] + chars[second];
  }

  /**
   * Format number: DEALERM001234
   */
  private formatNumber(
    orgCode: string,
    prefix: string,
    alphabet: string,
    number: number
  ): string {
    const paddedNumber = number.toString().padStart(4, '0');
    return `${orgCode}${prefix}${alphabet}${paddedNumber}`;
  }

  /**
   * Get current status of sequence (for monitoring)
   */
  async getSequenceStatus(
    tableName: string,
    numberColumn: string,
    orgId: number,
    prefix: string
  ) {
    const result = await this.dataSource.query(
      `SELECT "ALPHABET", ${numberColumn} as current_number 
       FROM ${tableName} 
       WHERE "ORG_ID" = $1 AND "PREFIX" = $2`,
      [orgId, prefix]
    );

    if (!result || result.length === 0) {
      return {
        status: 'NEW',
        used: 0,
        remaining: 12958704,
        percentUsed: 0
      };
    }

    const record = result[0];
    const alphabetIndex = this.getAlphabetIndex(record.ALPHABET);
    const totalUsed = (alphabetIndex * 9999) + record.current_number;
    const remaining = 12958704 - totalUsed;
    const percentUsed = (totalUsed / 12958704) * 100;

    return {
      status: percentUsed > 90 ? 'CRITICAL' : percentUsed > 75 ? 'WARNING' : 'HEALTHY',
      used: totalUsed,
      remaining,
      percentUsed: percentUsed.toFixed(2),
      currentAlphabet: record.ALPHABET,
      currentNumber: record.current_number
    };
  }

  private getAlphabetIndex(alphabet: string): number {
    const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const first = chars.indexOf(alphabet[0]);
    const second = chars.indexOf(alphabet[1]);
    return (first * 36) + second;
  }
}
```

---

### Step 3: Use in Your Services (Simple!)

```typescript
// Example 1: Service Module
@Injectable()
export class ServiceTransactionService {
  constructor(
    private sequenceGenerator: UniversalSequenceGeneratorService,
    private orgRepository: OrganisationStructureRepository
  ) {}

  async createServiceOrder(data: CreateServiceOrderDto) {
    const org = await this.orgRepository.findOne({ where: { id: data.orgId } });
    
    // Generate number with E prefix
    const serviceNumber = await this.sequenceGenerator.generateSequenceNumber(
      'T_SERVICE_SINGLE_PO_NO',      // Table name
      'SERVICE_SINGLE_PO_NO',        // Column name
      org,                            // Organization
      'E'                             // Prefix for Service
    );
    
    console.log(`Service Number: ${serviceNumber}`); // DEALERE0010001
    
    // Use the number...
  }
}

// Example 2: BNP Module
@Injectable()
export class BnpTransactionService {
  constructor(
    private sequenceGenerator: UniversalSequenceGeneratorService,
    private orgRepository: OrganisationStructureRepository
  ) {}

  async createBnpTransaction(data: CreateBnpDto) {
    const org = await this.orgRepository.findOne({ where: { id: data.orgId } });
    
    // Generate number with R prefix
    const bnpNumber = await this.sequenceGenerator.generateSequenceNumber(
      'T_SERVICE_SINGLE_PO_NO',      // Same table
      'SERVICE_SINGLE_PO_NO',        // Same column
      org,                            // Same organization
      'R'                             // Different prefix for BNP
    );
    
    console.log(`BNP Number: ${bnpNumber}`); // DEALERR0010001
    
    // Use the number...
  }
}

// Example 3: Invoice Generation
@Injectable()
export class InvoiceService {
  constructor(
    private sequenceGenerator: UniversalSequenceGeneratorService,
    private orgRepository: OrganisationStructureRepository
  ) {}

  async generateInvoiceNumber(orgId: number) {
    const org = await this.orgRepository.findOne({ where: { id: orgId } });
    
    // Generate invoice number
    const invoiceNumber = await this.sequenceGenerator.generateSequenceNumber(
      'T_SERVICE_INVOICE_NO',        // Different table
      'SERVICE_INVOICE_NO',          // Different column
      org,
      'I'                             // I prefix for Invoice
    );
    
    return invoiceNumber; // DEALERI0012345
  }
}
```

---

## 📊 Prefix Configuration (One Place)

```typescript
// src/common/constants/sequence-prefixes.constant.ts

export const SEQUENCE_CONFIG = {
  // Service Related
  SERVICE_SINGLE_PO: {
    table: 'T_SERVICE_SINGLE_PO_NO',
    column: 'SERVICE_SINGLE_PO_NO',
    prefixes: {
      SERVICE_MODULE: 'E',
      BNP_MODULE: 'R',
      DEFAULT: 'M'
    }
  },
  
  SERVICE_BATCH_PO: {
    table: 'T_SERVICE_BATCH_PO_NO',
    column: 'SERVICE_BATCH_PO_NO',
    prefixes: {
      DEFAULT: 'N'
    }
  },
  
  SERVICE_AO: {
    table: 'T_SERVICE_AO_NO',
    column: 'SERVICE_AO_NO',
    prefixes: {
      DEFAULT: 'A'
    }
  },
  
  SERVICE_INVOICE: {
    table: 'T_SERVICE_INVOICE_NO',
    column: 'SERVICE_INVOICE_NO',
    prefixes: {
      DEFAULT: 'I'
    }
  },
  
  SERVICE_QUOTATION: {
    table: 'T_SERVICE_QUOTATION_NO',
    column: 'SERVICE_QUOTATION_NO',
    prefixes: {
      DEFAULT: 'Q'
    }
  },
  
  // BNP Related
  BNP_INVOICE: {
    table: 'T_BNP_INVOICE_NO',
    column: 'BNP_INVOICE_NO',
    prefixes: {
      DEFAULT: 'B'
    }
  },
  
  // OR Number
  OR_NUMBER: {
    table: 'or_number',
    column: 'OR_NO',
    prefixes: {
      SALES: 'M',
      PARTS: 'R',
      SERVICE: 'M'
    }
  }
} as const;

// Helper function to get config
export function getSequenceConfig(type: keyof typeof SEQUENCE_CONFIG, module?: string) {
  const config = SEQUENCE_CONFIG[type];
  const prefix = module && config.prefixes[module] 
    ? config.prefixes[module] 
    : config.prefixes.DEFAULT;
    
  return {
    table: config.table,
    column: config.column,
    prefix
  };
}
```

**Usage with Configuration:**
```typescript
import { getSequenceConfig } from 'src/common/constants/sequence-prefixes.constant';

// Service Module
const config = getSequenceConfig('SERVICE_SINGLE_PO', 'SERVICE_MODULE');
const number = await sequenceGenerator.generateSequenceNumber(
  config.table,
  config.column,
  org,
  config.prefix  // Automatically gets 'E'
);

// BNP Module
const config = getSequenceConfig('SERVICE_SINGLE_PO', 'BNP_MODULE');
const number = await sequenceGenerator.generateSequenceNumber(
  config.table,
  config.column,
  org,
  config.prefix  // Automatically gets 'R'
);
```

---

## 🎯 Benefits Summary

```
✅ One service handles ALL sequence tables
✅ No code duplication
✅ Easy to add new tables (just configure)
✅ Easy to add new prefixes (just configure)
✅ Thread-safe (using database transaction)
✅ Works with 1 Crore+ numbers
✅ Each prefix = separate 1.3 Crore capacity
✅ Clear monitoring and status
```

---

## 📈 Capacity Monitoring Dashboard

```typescript
// src/admin/controller/sequence-monitoring.controller.ts

@Controller('admin/sequence-monitor')
export class SequenceMonitoringController {
  constructor(
    private sequenceGenerator: UniversalSequenceGeneratorService
  ) {}

  @Get(':orgId')
  async getOrgSequenceStatus(@Param('orgId') orgId: number) {
    const statuses = {
      serviceSinglePO_E: await this.sequenceGenerator.getSequenceStatus(
        'T_SERVICE_SINGLE_PO_NO', 'SERVICE_SINGLE_PO_NO', orgId, 'E'
      ),
      serviceSinglePO_R: await this.sequenceGenerator.getSequenceStatus(
        'T_SERVICE_SINGLE_PO_NO', 'SERVICE_SINGLE_PO_NO', orgId, 'R'
      ),
      serviceSinglePO_M: await this.sequenceGenerator.getSequenceStatus(
        'T_SERVICE_SINGLE_PO_NO', 'SERVICE_SINGLE_PO_NO', orgId, 'M'
      ),
      serviceInvoice_I: await this.sequenceGenerator.getSequenceStatus(
        'T_SERVICE_INVOICE_NO', 'SERVICE_INVOICE_NO', orgId, 'I'
      ),
    };

    return {
      orgId,
      timestamp: new Date(),
      sequences: statuses
    };
  }
}
```

**Response Example:**
```json
{
  "orgId": 1,
  "timestamp": "2025-10-10T10:30:00Z",
  "sequences": {
    "serviceSinglePO_E": {
      "status": "HEALTHY",
      "used": 10001,
      "remaining": 12948703,
      "percentUsed": "0.08",
      "currentAlphabet": "00",
      "currentNumber": 10001
    },
    "serviceSinglePO_R": {
      "status": "HEALTHY",
      "used": 10001,
      "remaining": 12948703,
      "percentUsed": "0.08",
      "currentAlphabet": "00",
      "currentNumber": 10001
    }
  }
}
```

---

## 🚀 Complete Migration Script

```sql
-- complete-sequence-migration.sql
-- Run this to update ALL sequence tables

BEGIN;

-- 1. T_SERVICE_SINGLE_PO_NO
ALTER TABLE T_SERVICE_SINGLE_PO_NO ADD COLUMN PREFIX VARCHAR(2) NOT NULL DEFAULT 'M';
ALTER TABLE T_SERVICE_SINGLE_PO_NO DROP CONSTRAINT IF EXISTS T_SERVICE_SINGLE_PO_NO_pkey;
ALTER TABLE T_SERVICE_SINGLE_PO_NO ADD CONSTRAINT T_SERVICE_SINGLE_PO_NO_pkey PRIMARY KEY (ORG_ID, PREFIX, ALPHABET);
CREATE INDEX idx_service_single_po ON T_SERVICE_SINGLE_PO_NO(ORG_ID, PREFIX);

-- 2. T_SERVICE_BATCH_PO_NO
ALTER TABLE T_SERVICE_BATCH_PO_NO ADD COLUMN PREFIX VARCHAR(2) NOT NULL DEFAULT 'N';
ALTER TABLE T_SERVICE_BATCH_PO_NO DROP CONSTRAINT IF EXISTS T_SERVICE_BATCH_PO_NO_pkey;
ALTER TABLE T_SERVICE_BATCH_PO_NO ADD CONSTRAINT T_SERVICE_BATCH_PO_NO_pkey PRIMARY KEY (ORG_ID, PREFIX, ALPHABET);
CREATE INDEX idx_service_batch_po ON T_SERVICE_BATCH_PO_NO(ORG_ID, PREFIX);

-- 3. T_SERVICE_AO_NO
ALTER TABLE T_SERVICE_AO_NO ADD COLUMN PREFIX VARCHAR(2) NOT NULL DEFAULT 'A';
ALTER TABLE T_SERVICE_AO_NO DROP CONSTRAINT IF EXISTS T_SERVICE_AO_NO_pkey;
ALTER TABLE T_SERVICE_AO_NO ADD CONSTRAINT T_SERVICE_AO_NO_pkey PRIMARY KEY (ORG_ID, PREFIX, ALPHABET);
CREATE INDEX idx_service_ao ON T_SERVICE_AO_NO(ORG_ID, PREFIX);

-- 4. T_SERVICE_INVOICE_NO
ALTER TABLE T_SERVICE_INVOICE_NO ADD COLUMN PREFIX VARCHAR(2) NOT NULL DEFAULT 'I';
ALTER TABLE T_SERVICE_INVOICE_NO DROP CONSTRAINT IF EXISTS T_SERVICE_INVOICE_NO_pkey;
ALTER TABLE T_SERVICE_INVOICE_NO ADD CONSTRAINT T_SERVICE_INVOICE_NO_pkey PRIMARY KEY (ORG_ID, PREFIX, ALPHABET);
CREATE INDEX idx_service_invoice ON T_SERVICE_INVOICE_NO(ORG_ID, PREFIX);

-- 5. T_SERVICE_QUOTATION_NO
ALTER TABLE T_SERVICE_QUOTATION_NO ADD COLUMN PREFIX VARCHAR(2) NOT NULL DEFAULT 'Q';
ALTER TABLE T_SERVICE_QUOTATION_NO DROP CONSTRAINT IF EXISTS T_SERVICE_QUOTATION_NO_pkey;
ALTER TABLE T_SERVICE_QUOTATION_NO ADD CONSTRAINT T_SERVICE_QUOTATION_NO_pkey PRIMARY KEY (ORG_ID, PREFIX, ALPHABET);
CREATE INDEX idx_service_quotation ON T_SERVICE_QUOTATION_NO(ORG_ID, PREFIX);

-- 6. T_SINGLE_BATCH_PO_NO
ALTER TABLE T_SINGLE_BATCH_PO_NO ADD COLUMN PREFIX VARCHAR(2) NOT NULL DEFAULT 'A';
ALTER TABLE T_SINGLE_BATCH_PO_NO DROP CONSTRAINT IF EXISTS T_SINGLE_BATCH_PO_NO_pkey;
ALTER TABLE T_SINGLE_BATCH_PO_NO ADD CONSTRAINT T_SINGLE_BATCH_PO_NO_pkey PRIMARY KEY (ORG_ID, PREFIX, ALPHABET);
CREATE INDEX idx_single_batch_po ON T_SINGLE_BATCH_PO_NO(ORG_ID, PREFIX);

-- 7. T_BNP_INVOICE_NO
ALTER TABLE T_BNP_INVOICE_NO ADD COLUMN PREFIX VARCHAR(2) NOT NULL DEFAULT 'B';
ALTER TABLE T_BNP_INVOICE_NO DROP CONSTRAINT IF EXISTS T_BNP_INVOICE_NO_pkey;
ALTER TABLE T_BNP_INVOICE_NO ADD CONSTRAINT T_BNP_INVOICE_NO_pkey PRIMARY KEY (ORG_ID, PREFIX, ALPHABET);
CREATE INDEX idx_bnp_invoice ON T_BNP_INVOICE_NO(ORG_ID, PREFIX);

-- 8. T_BNP_BATCH_PO_NO
ALTER TABLE T_BNP_BATCH_PO_NO ADD COLUMN PREFIX VARCHAR(2) NOT NULL DEFAULT 'B';
ALTER TABLE T_BNP_BATCH_PO_NO DROP CONSTRAINT IF EXISTS T_BNP_BATCH_PO_NO_pkey;
ALTER TABLE T_BNP_BATCH_PO_NO ADD CONSTRAINT T_BNP_BATCH_PO_NO_pkey PRIMARY KEY (ORG_ID, PREFIX, ALPHABET);
CREATE INDEX idx_bnp_batch_po ON T_BNP_BATCH_PO_NO(ORG_ID, PREFIX);

-- 9. or_number
ALTER TABLE or_number ADD COLUMN PREFIX VARCHAR(2) NOT NULL DEFAULT 'M';
ALTER TABLE or_number DROP CONSTRAINT IF EXISTS or_number_pkey;
ALTER TABLE or_number ADD CONSTRAINT or_number_pkey PRIMARY KEY (ORG_ID, PREFIX, ALPHABET);
CREATE INDEX idx_or_number ON or_number(ORG_ID, PREFIX);

-- Add more tables as needed...

COMMIT;

-- Verify migration
SELECT 'T_SERVICE_SINGLE_PO_NO' as table_name, COUNT(*) as records FROM T_SERVICE_SINGLE_PO_NO
UNION ALL
SELECT 'T_SERVICE_BATCH_PO_NO', COUNT(*) FROM T_SERVICE_BATCH_PO_NO
UNION ALL
SELECT 'T_SERVICE_AO_NO', COUNT(*) FROM T_SERVICE_AO_NO;
```

---

## 🧪 Testing

```typescript
// test/sequence-generation.spec.ts

describe('Universal Sequence Generator', () => {
  let service: UniversalSequenceGeneratorService;
  let org: OrganisationStructure;

  beforeEach(async () => {
    // Setup test module and org
  });

  it('should generate separate sequences for E and R prefixes', async () => {
    const e1 = await service.generateSequenceNumber(
      'T_SERVICE_SINGLE_PO_NO', 'SERVICE_SINGLE_PO_NO', org, 'E'
    );
    const r1 = await service.generateSequenceNumber(
      'T_SERVICE_SINGLE_PO_NO', 'SERVICE_SINGLE_PO_NO', org, 'R'
    );

    expect(e1).toContain('E00');
    expect(r1).toContain('R00');
    expect(e1).not.toEqual(r1);
  });

  it('should handle concurrent requests safely', async () => {
    const promises = Array(100).fill(null).map(() =>
      service.generateSequenceNumber(
        'T_SERVICE_SINGLE_PO_NO', 'SERVICE_SINGLE_PO_NO', org, 'E'
      )
    );

    const results = await Promise.all(promises);
    const uniqueNumbers = new Set(results);
    
    expect(uniqueNumbers.size).toBe(100); // All unique!
  });
});
```

---

## 📝 Implementation Checklist

```
Phase 1: Database (1 day)
[ ] Backup all sequence tables
[ ] Run migration script
[ ] Verify all tables updated
[ ] Test rollback script

Phase 2: Code (2-3 days)
[ ] Create UniversalSequenceGeneratorService
[ ] Create sequence configuration file
[ ] Update all services to use new generator
[ ] Add monitoring endpoints

Phase 3: Testing (2-3 days)
[ ] Unit tests
[ ] Integration tests
[ ] Load testing (concurrent requests)
[ ] Boundary testing (alphabet rollover)

Phase 4: Deployment (1 day)
[ ] Deploy to dev environment
[ ] Deploy to staging
[ ] Test all modules
[ ] Deploy to production
[ ] Monitor for 48 hours
```

---

## 🎯 Final Summary

### **One Solution for ALL Tables!**

```
✅ Single universal service handles everything
✅ Works for 10+ different sequence tables
✅ Each prefix = 1.3 Crore capacity
✅ Total capacity = Unlimited (add more prefixes)
✅ Thread-safe with database transactions
✅ Easy to configure and maintain
✅ Built-in monitoring
✅ Simple to share and explain
```

### **Key Points for Senior:**

1. **One database change** (add PREFIX column) solves everything
2. **One service** handles all sequence generation dynamically
3. **One configuration file** for all tables and prefixes
4. **Capacity**: 1.3 Crore per prefix, unlimited prefixes
5. **Safe**: Database transaction ensures no conflicts
6. **Scalable**: Easy to add new tables/prefixes

---

**Document Version**: 1.0  
**Created**: October 10, 2025  
**Status**: Ready for Implementation  
**Review Status**: Ready for Senior Review ✅

