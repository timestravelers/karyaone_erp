// Auto-generated from masterData.registry.js & erpConfig.js for KaryaONE ERP Static Demo
export const DEMO_REGISTRY = {
  "branches": {
    "key": "branches",
    "label": "Branch / Business Unit",
    "codeField": "code",
    "nameField": "name",
    "autoCodePrefix": "BR",
    "fields": [
      {
        "name": "code",
        "label": "Kode Cabang",
        "type": "text",
        "required": false,
        "autoNumber": true
      },
      {
        "name": "name",
        "label": "Nama Cabang",
        "type": "text",
        "required": true
      },
      {
        "name": "address",
        "label": "Alamat",
        "type": "textarea"
      },
      {
        "name": "phone",
        "label": "Telepon",
        "type": "text"
      },
      {
        "name": "manager_name",
        "label": "Kepala Cabang",
        "type": "text"
      }
    ]
  },
  "departments": {
    "key": "departments",
    "label": "Department",
    "codeField": "code",
    "nameField": "name",
    "autoCodePrefix": "DEPT",
    "fields": [
      {
        "name": "code",
        "label": "Kode Dept",
        "type": "text",
        "required": false,
        "autoNumber": true
      },
      {
        "name": "name",
        "label": "Nama Departemen",
        "type": "text",
        "required": true
      },
      {
        "name": "branch_id",
        "label": "Cabang",
        "type": "relation",
        "relationEntity": "branches",
        "relationLabel": "name"
      },
      {
        "name": "description",
        "label": "Deskripsi",
        "type": "textarea"
      }
    ]
  },
  "employees": {
    "key": "employees",
    "label": "Employee",
    "codeField": "code",
    "nameField": "name",
    "autoCodePrefix": "EMP",
    "fields": [
      {
        "name": "code",
        "label": "NIK / Kode",
        "type": "text",
        "required": false,
        "autoNumber": true
      },
      {
        "name": "full_name",
        "label": "Nama Lengkap",
        "type": "text",
        "required": true
      },
      {
        "name": "job_title",
        "label": "Jabatan",
        "type": "text"
      },
      {
        "name": "department_id",
        "label": "Departemen",
        "type": "relation",
        "relationEntity": "departments",
        "relationLabel": "name"
      },
      {
        "name": "branch_id",
        "label": "Cabang",
        "type": "relation",
        "relationEntity": "branches",
        "relationLabel": "name"
      },
      {
        "name": "email",
        "label": "Email",
        "type": "email"
      },
      {
        "name": "phone",
        "label": "Telepon",
        "type": "text"
      },
      {
        "name": "join_date",
        "label": "Tgl Bergabung",
        "type": "date"
      },
      {
        "name": "employment_status",
        "label": "Status",
        "type": "select",
        "options": [
          "active",
          "probation",
          "contract",
          "resigned"
        ],
        "defaultValue": "active"
      }
    ]
  },
  "customers": {
    "key": "customers",
    "label": "Customer",
    "codeField": "code",
    "nameField": "name",
    "autoCodePrefix": "CUST",
    "fields": [
      {
        "name": "code",
        "label": "Kode Customer",
        "type": "text",
        "required": false,
        "autoNumber": true
      },
      {
        "name": "name",
        "label": "Nama Perusahaan",
        "type": "text",
        "required": true
      },
      {
        "name": "classification",
        "label": "Klasifikasi",
        "type": "select",
        "options": [
          "VIP",
          "Enterprise",
          "Regular",
          "Government"
        ],
        "defaultValue": "Regular"
      },
      {
        "name": "tax_number",
        "label": "NPWP",
        "type": "text"
      },
      {
        "name": "email",
        "label": "Email",
        "type": "email"
      },
      {
        "name": "phone",
        "label": "Telepon",
        "type": "text"
      },
      {
        "name": "address",
        "label": "Alamat",
        "type": "textarea"
      },
      {
        "name": "payment_term_id",
        "label": "Payment Terms",
        "type": "relation",
        "relationEntity": "payment_terms",
        "relationLabel": "name"
      },
      {
        "name": "currency_id",
        "label": "Mata Uang",
        "type": "relation",
        "relationEntity": "currencies",
        "relationLabel": "code"
      },
      {
        "name": "credit_limit",
        "label": "Limit Kredit",
        "type": "currency",
        "defaultValue": 0,
        "min": 0
      }
    ]
  },
  "vendors": {
    "key": "vendors",
    "label": "Vendor / Supplier",
    "codeField": "code",
    "nameField": "name",
    "autoCodePrefix": "VND",
    "fields": [
      {
        "name": "code",
        "label": "Kode Vendor",
        "type": "text",
        "required": false,
        "autoNumber": true
      },
      {
        "name": "name",
        "label": "Nama Vendor",
        "type": "text",
        "required": true
      },
      {
        "name": "category",
        "label": "Kategori",
        "type": "select",
        "options": [
          "Supplier",
          "Kontraktor",
          "Fabricator",
          "Jasa",
          "Rental"
        ],
        "defaultValue": "Supplier"
      },
      {
        "name": "tax_number",
        "label": "NPWP",
        "type": "text"
      },
      {
        "name": "email",
        "label": "Email",
        "type": "email"
      },
      {
        "name": "phone",
        "label": "Telepon",
        "type": "text"
      },
      {
        "name": "address",
        "label": "Alamat",
        "type": "textarea"
      },
      {
        "name": "payment_term_id",
        "label": "Payment Terms",
        "type": "relation",
        "relationEntity": "payment_terms",
        "relationLabel": "name"
      },
      {
        "name": "currency_id",
        "label": "Mata Uang",
        "type": "relation",
        "relationEntity": "currencies",
        "relationLabel": "code"
      }
    ]
  },
  "subcontractors": {
    "key": "subcontractors",
    "label": "Subcontractor",
    "codeField": "code",
    "nameField": "name",
    "autoCodePrefix": "SUB",
    "fields": [
      {
        "name": "code",
        "label": "Kode Subkon",
        "type": "text",
        "required": false,
        "autoNumber": true
      },
      {
        "name": "name",
        "label": "Nama Subkontraktor",
        "type": "text",
        "required": true
      },
      {
        "name": "specialty",
        "label": "Spesialisasi",
        "type": "text"
      },
      {
        "name": "tax_number",
        "label": "NPWP",
        "type": "text"
      },
      {
        "name": "email",
        "label": "Email",
        "type": "email"
      },
      {
        "name": "phone",
        "label": "Telepon",
        "type": "text"
      },
      {
        "name": "address",
        "label": "Alamat",
        "type": "textarea"
      }
    ]
  },
  "contacts": {
    "key": "contacts",
    "label": "Contact Person",
    "codeField": "code",
    "nameField": "name",
    "autoCodePrefix": "",
    "fields": [
      {
        "name": "partner_type",
        "label": "Tipe Partner",
        "type": "select",
        "options": [
          "customer",
          "vendor",
          "subcontractor"
        ],
        "required": true
      },
      {
        "name": "partner_id",
        "label": "ID Partner",
        "type": "text",
        "required": true
      },
      {
        "name": "full_name",
        "label": "Nama Kontak",
        "type": "text",
        "required": true
      },
      {
        "name": "job_title",
        "label": "Jabatan",
        "type": "text"
      },
      {
        "name": "department_name",
        "label": "Departemen",
        "type": "text"
      },
      {
        "name": "phone",
        "label": "Telepon",
        "type": "text"
      },
      {
        "name": "email",
        "label": "Email",
        "type": "email"
      },
      {
        "name": "address",
        "label": "Alamat",
        "type": "textarea"
      },
      {
        "name": "notes",
        "label": "Catatan",
        "type": "textarea"
      },
      {
        "name": "is_primary",
        "label": "Kontak Utama",
        "type": "boolean",
        "defaultValue": 0
      }
    ]
  },
  "projects": {
    "key": "projects",
    "label": "Project",
    "codeField": "code",
    "nameField": "name",
    "autoCodePrefix": "CNT",
    "fields": [
      {
        "name": "code",
        "label": "Kode Proyek",
        "type": "text",
        "required": false,
        "autoNumber": true
      },
      {
        "name": "name",
        "label": "Nama Proyek",
        "type": "text",
        "required": true
      },
      {
        "name": "customer_id",
        "label": "Customer",
        "type": "relation",
        "relationEntity": "customers",
        "relationLabel": "name"
      },
      {
        "name": "manager_id",
        "label": "Project Manager",
        "type": "relation",
        "relationEntity": "employees",
        "relationLabel": "full_name"
      },
      {
        "name": "location",
        "label": "Lokasi",
        "type": "text"
      },
      {
        "name": "start_date",
        "label": "Tgl Mulai",
        "type": "date"
      },
      {
        "name": "end_date",
        "label": "Tgl Selesai",
        "type": "date"
      },
      {
        "name": "contract_value",
        "label": "Nilai Kontrak",
        "type": "currency",
        "defaultValue": 0
      },
      {
        "name": "budget",
        "label": "Budget",
        "type": "currency",
        "defaultValue": 0
      },
      {
        "name": "status",
        "label": "Status",
        "type": "select",
        "options": [
          "Draft",
          "Running",
          "Completed"
        ],
        "defaultValue": "Draft"
      }
    ]
  },
  "project_sites": {
    "key": "project_sites",
    "label": "Site / Location",
    "codeField": "code",
    "nameField": "name",
    "autoCodePrefix": "SITE",
    "fields": [
      {
        "name": "code",
        "label": "Kode Site",
        "type": "text",
        "required": false,
        "autoNumber": true
      },
      {
        "name": "name",
        "label": "Nama Site",
        "type": "text",
        "required": true
      },
      {
        "name": "project_id",
        "label": "Proyek",
        "type": "relation",
        "relationEntity": "projects",
        "relationLabel": "name"
      },
      {
        "name": "address",
        "label": "Alamat Site",
        "type": "textarea"
      },
      {
        "name": "pic_name",
        "label": "Nama PIC",
        "type": "text"
      },
      {
        "name": "pic_phone",
        "label": "Telepon PIC",
        "type": "text"
      }
    ]
  },
  "warehouses": {
    "key": "warehouses",
    "label": "Warehouse",
    "codeField": "code",
    "nameField": "name",
    "autoCodePrefix": "WH",
    "fields": [
      {
        "name": "code",
        "label": "Kode Gudang",
        "type": "text",
        "required": false,
        "autoNumber": true
      },
      {
        "name": "name",
        "label": "Nama Gudang",
        "type": "text",
        "required": true
      },
      {
        "name": "warehouse_type",
        "label": "Tipe Gudang",
        "type": "select",
        "options": [
          "Main",
          "Workshop",
          "Project",
          "Site",
          "Temporary",
          "Quarantine"
        ],
        "required": true
      },
      {
        "name": "branch_id",
        "label": "Cabang",
        "type": "relation",
        "relationEntity": "branches",
        "relationLabel": "name"
      },
      {
        "name": "project_id",
        "label": "Proyek",
        "type": "relation",
        "relationEntity": "projects",
        "relationLabel": "name"
      },
      {
        "name": "address",
        "label": "Alamat",
        "type": "textarea"
      }
    ]
  },
  "warehouse_locations": {
    "key": "warehouse_locations",
    "label": "Warehouse Location / Bin",
    "codeField": "code",
    "nameField": "name",
    "autoCodePrefix": "LOC",
    "fields": [
      {
        "name": "code",
        "label": "Kode Lokasi",
        "type": "text",
        "required": false,
        "autoNumber": true
      },
      {
        "name": "name",
        "label": "Nama Rak / Bin",
        "type": "text",
        "required": true
      },
      {
        "name": "warehouse_id",
        "label": "Gudang",
        "type": "relation",
        "relationEntity": "warehouses",
        "relationLabel": "name",
        "required": true
      },
      {
        "name": "zone",
        "label": "Zona",
        "type": "text"
      }
    ]
  },
  "workshops": {
    "key": "workshops",
    "label": "Workshop",
    "codeField": "code",
    "nameField": "name",
    "autoCodePrefix": "WS",
    "fields": [
      {
        "name": "code",
        "label": "Kode Workshop",
        "type": "text",
        "required": false,
        "autoNumber": true
      },
      {
        "name": "name",
        "label": "Nama Workshop",
        "type": "text",
        "required": true
      },
      {
        "name": "warehouse_id",
        "label": "Gudang Workshop",
        "type": "relation",
        "relationEntity": "warehouses",
        "relationLabel": "name"
      },
      {
        "name": "supervisor_id",
        "label": "Supervisor",
        "type": "relation",
        "relationEntity": "employees",
        "relationLabel": "full_name"
      },
      {
        "name": "location",
        "label": "Lokasi",
        "type": "text"
      }
    ]
  },
  "vehicles": {
    "key": "vehicles",
    "label": "Vehicle",
    "codeField": "code",
    "nameField": "name",
    "autoCodePrefix": "VEH",
    "fields": [
      {
        "name": "code",
        "label": "Kode Kendaraan",
        "type": "text",
        "required": false,
        "autoNumber": true
      },
      {
        "name": "name",
        "label": "Nama Kendaraan",
        "type": "text",
        "required": true
      },
      {
        "name": "license_plate",
        "label": "Nomor Polisi",
        "type": "text",
        "required": true
      },
      {
        "name": "vehicle_type",
        "label": "Jenis",
        "type": "text"
      },
      {
        "name": "brand",
        "label": "Merek",
        "type": "text"
      },
      {
        "name": "model",
        "label": "Model",
        "type": "text"
      },
      {
        "name": "year",
        "label": "Tahun",
        "type": "number"
      },
      {
        "name": "capacity",
        "label": "Kapasitas",
        "type": "text"
      },
      {
        "name": "ownership_status",
        "label": "Kepemilikan",
        "type": "select",
        "options": [
          "Owned",
          "Leased",
          "Rented"
        ],
        "defaultValue": "Owned"
      },
      {
        "name": "assigned_driver_id",
        "label": "Driver Utama",
        "type": "relation",
        "relationEntity": "drivers",
        "relationLabel": "full_name"
      },
      {
        "name": "insurance_expiry",
        "label": "Expired Asuransi",
        "type": "date"
      },
      {
        "name": "stnk_expiry",
        "label": "Expired STNK",
        "type": "date"
      },
      {
        "name": "kir_expiry",
        "label": "Expired KIR",
        "type": "date"
      },
      {
        "name": "condition_status",
        "label": "Kondisi",
        "type": "select",
        "options": [
          "Good",
          "Maintenance",
          "Damaged"
        ],
        "defaultValue": "Good"
      },
      {
        "name": "current_location",
        "label": "Lokasi Saat Ini",
        "type": "text"
      }
    ]
  },
  "drivers": {
    "key": "drivers",
    "label": "Driver",
    "codeField": "code",
    "nameField": "name",
    "autoCodePrefix": "DRV",
    "fields": [
      {
        "name": "code",
        "label": "Kode Driver",
        "type": "text",
        "required": false,
        "autoNumber": true
      },
      {
        "name": "full_name",
        "label": "Nama Driver",
        "type": "text",
        "required": true
      },
      {
        "name": "phone",
        "label": "Telepon",
        "type": "text"
      },
      {
        "name": "license_number",
        "label": "Nomor SIM",
        "type": "text"
      },
      {
        "name": "license_expiry",
        "label": "Masa Berlaku SIM",
        "type": "date"
      },
      {
        "name": "department_id",
        "label": "Departemen",
        "type": "relation",
        "relationEntity": "departments",
        "relationLabel": "name"
      },
      {
        "name": "employment_status",
        "label": "Status",
        "type": "select",
        "options": [
          "active",
          "on_leave",
          "inactive"
        ],
        "defaultValue": "active"
      }
    ]
  },
  "tools": {
    "key": "tools",
    "label": "Tools",
    "codeField": "code",
    "nameField": "name",
    "autoCodePrefix": "TLS",
    "fields": [
      {
        "name": "asset_code",
        "label": "Asset Code",
        "type": "text",
        "required": false,
        "autoNumber": true
      },
      {
        "name": "name",
        "label": "Nama Alat",
        "type": "text",
        "required": true
      },
      {
        "name": "category",
        "label": "Kategori",
        "type": "text"
      },
      {
        "name": "brand",
        "label": "Merek",
        "type": "text"
      },
      {
        "name": "model",
        "label": "Model",
        "type": "text"
      },
      {
        "name": "serial_number",
        "label": "Serial Number",
        "type": "text"
      },
      {
        "name": "warehouse_id",
        "label": "Gudang",
        "type": "relation",
        "relationEntity": "warehouses",
        "relationLabel": "name"
      },
      {
        "name": "project_id",
        "label": "Proyek",
        "type": "relation",
        "relationEntity": "projects",
        "relationLabel": "name"
      },
      {
        "name": "condition_status",
        "label": "Kondisi",
        "type": "select",
        "options": [
          "Good",
          "Fair",
          "Repair",
          "Damaged",
          "Lost"
        ],
        "defaultValue": "Good"
      },
      {
        "name": "availability_status",
        "label": "Ketersediaan",
        "type": "select",
        "options": [
          "Available",
          "Borrowed",
          "On Site",
          "Maintenance",
          "Damaged",
          "Lost"
        ],
        "defaultValue": "Available"
      }
    ]
  },
  "equipment": {
    "key": "equipment",
    "label": "Equipment",
    "codeField": "code",
    "nameField": "name",
    "autoCodePrefix": "EQP",
    "fields": [
      {
        "name": "asset_code",
        "label": "Asset Code",
        "type": "text",
        "required": false,
        "autoNumber": true
      },
      {
        "name": "name",
        "label": "Nama Equipment",
        "type": "text",
        "required": true
      },
      {
        "name": "category",
        "label": "Kategori",
        "type": "text"
      },
      {
        "name": "brand",
        "label": "Merek",
        "type": "text"
      },
      {
        "name": "model",
        "label": "Model",
        "type": "text"
      },
      {
        "name": "serial_number",
        "label": "Serial Number",
        "type": "text"
      },
      {
        "name": "warehouse_id",
        "label": "Gudang",
        "type": "relation",
        "relationEntity": "warehouses",
        "relationLabel": "name"
      },
      {
        "name": "condition_status",
        "label": "Kondisi",
        "type": "select",
        "options": [
          "Operational",
          "Standby",
          "Maintenance",
          "Decommissioned"
        ],
        "defaultValue": "Operational"
      }
    ]
  },
  "consumables": {
    "key": "consumables",
    "label": "Consumables",
    "codeField": "code",
    "nameField": "name",
    "autoCodePrefix": "CNS",
    "fields": [
      {
        "name": "code",
        "label": "Kode Barang",
        "type": "text",
        "required": false,
        "autoNumber": true
      },
      {
        "name": "name",
        "label": "Nama Consumable",
        "type": "text",
        "required": true
      },
      {
        "name": "category",
        "label": "Kategori",
        "type": "select",
        "options": [
          "Stationery",
          "Electrical Materials",
          "Mechanical Materials",
          "Workshop Supplies",
          "Safety Supplies",
          "Cleaning Supplies",
          "Spare Parts",
          "General Consumables"
        ],
        "defaultValue": "General Consumables"
      },
      {
        "name": "uom_id",
        "label": "UOM",
        "type": "relation",
        "relationEntity": "uoms",
        "relationLabel": "code"
      },
      {
        "name": "warehouse_id",
        "label": "Gudang Default",
        "type": "relation",
        "relationEntity": "warehouses",
        "relationLabel": "name"
      },
      {
        "name": "min_stock",
        "label": "Min Stok",
        "type": "number",
        "defaultValue": 0,
        "min": 0
      },
      {
        "name": "reorder_level",
        "label": "Reorder Level",
        "type": "number",
        "defaultValue": 0,
        "min": 0
      },
      {
        "name": "unit_cost",
        "label": "Harga Satuan",
        "type": "currency",
        "defaultValue": 0,
        "min": 0
      }
    ]
  },
  "product_categories": {
    "key": "product_categories",
    "label": "Kategori Material",
    "codeField": "code",
    "nameField": "name",
    "autoCodePrefix": "CAT",
    "fields": [
      {
        "name": "code",
        "label": "Kode Kategori",
        "type": "text",
        "required": false,
        "autoNumber": true
      },
      {
        "name": "name",
        "label": "Nama Kategori",
        "type": "text",
        "required": true
      }
    ]
  },
  "products": {
    "key": "products",
    "label": "Material",
    "codeField": "code",
    "nameField": "name",
    "autoCodePrefix": "MAT",
    "fields": [
      {
        "name": "code",
        "label": "SKU / Kode",
        "type": "text",
        "required": false,
        "autoNumber": true
      },
      {
        "name": "name",
        "label": "Nama Material",
        "type": "text",
        "required": true
      },
      {
        "name": "product_type",
        "label": "Tipe Material",
        "type": "select",
        "options": [
          "material",
          "goods",
          "service"
        ],
        "defaultValue": "material"
      },
      {
        "name": "category_id",
        "label": "Kategori",
        "type": "relation",
        "relationEntity": "product_categories",
        "relationLabel": "name"
      },
      {
        "name": "uom_id",
        "label": "UOM",
        "type": "relation",
        "relationEntity": "uoms",
        "relationLabel": "code"
      },
      {
        "name": "standard_price",
        "label": "Harga Standar",
        "type": "currency",
        "defaultValue": 0,
        "min": 0
      },
      {
        "name": "min_stock",
        "label": "Min Stok",
        "type": "number",
        "defaultValue": 0,
        "min": 0
      },
      {
        "name": "reorder_level",
        "label": "Reorder Level",
        "type": "number",
        "defaultValue": 0,
        "min": 0
      },
      {
        "name": "track_serial",
        "label": "Track Serial",
        "type": "boolean",
        "defaultValue": 0
      },
      {
        "name": "track_batch",
        "label": "Track Batch",
        "type": "boolean",
        "defaultValue": 0
      }
    ]
  },
  "uoms": {
    "key": "uoms",
    "label": "Satuan / UOM",
    "codeField": "code",
    "nameField": "name",
    "autoCodePrefix": "UOM",
    "fields": [
      {
        "name": "code",
        "label": "Kode UOM",
        "type": "text",
        "required": false,
        "autoNumber": true
      },
      {
        "name": "name",
        "label": "Nama Satuan",
        "type": "text",
        "required": true
      },
      {
        "name": "category",
        "label": "Kategori",
        "type": "select",
        "options": [
          "Unit",
          "Berat",
          "Panjang",
          "Volume",
          "Luas",
          "Waktu",
          "Set"
        ],
        "defaultValue": "Unit"
      }
    ]
  },
  "currencies": {
    "key": "currencies",
    "label": "Currency",
    "codeField": "code",
    "nameField": "name",
    "autoCodePrefix": "CUR",
    "fields": [
      {
        "name": "code",
        "label": "Kode Mata Uang",
        "type": "text",
        "required": false,
        "autoNumber": true
      },
      {
        "name": "name",
        "label": "Nama Mata Uang",
        "type": "text",
        "required": true
      },
      {
        "name": "symbol",
        "label": "Simbol",
        "type": "text",
        "required": true
      },
      {
        "name": "exchange_rate",
        "label": "Kurs terhadap Base",
        "type": "decimal",
        "defaultValue": 1,
        "min": 0
      },
      {
        "name": "is_base",
        "label": "Mata Uang Dasar",
        "type": "boolean",
        "defaultValue": 0
      }
    ]
  },
  "taxes": {
    "key": "taxes",
    "label": "Tax Configuration",
    "codeField": "code",
    "nameField": "name",
    "autoCodePrefix": "TAX",
    "fields": [
      {
        "name": "code",
        "label": "Kode Pajak",
        "type": "text",
        "required": false,
        "autoNumber": true
      },
      {
        "name": "name",
        "label": "Nama Pajak",
        "type": "text",
        "required": true
      },
      {
        "name": "category",
        "label": "Kategori",
        "type": "select",
        "options": [
          "PPN",
          "PPh",
          "Other"
        ],
        "required": true
      },
      {
        "name": "rate",
        "label": "Tarif (%)",
        "type": "decimal",
        "required": true,
        "min": 0
      },
      {
        "name": "effective_from",
        "label": "Berlaku Mulai",
        "type": "date",
        "required": true
      },
      {
        "name": "effective_to",
        "label": "Berlaku Sampai",
        "type": "date"
      },
      {
        "name": "is_withholding",
        "label": "Pajak Potong (Withholding)",
        "type": "boolean",
        "defaultValue": 0
      }
    ]
  },
  "payment_terms": {
    "key": "payment_terms",
    "label": "Payment Terms",
    "codeField": "code",
    "nameField": "name",
    "autoCodePrefix": "TERM",
    "fields": [
      {
        "name": "code",
        "label": "Kode Term",
        "type": "text",
        "required": false,
        "autoNumber": true
      },
      {
        "name": "name",
        "label": "Nama Term",
        "type": "text",
        "required": true
      },
      {
        "name": "days",
        "label": "Jatuh Tempo (Hari)",
        "type": "number",
        "defaultValue": 0,
        "min": 0
      },
      {
        "name": "description",
        "label": "Keterangan",
        "type": "textarea"
      }
    ]
  },
  "delivery_terms": {
    "key": "delivery_terms",
    "label": "Delivery Terms",
    "codeField": "code",
    "nameField": "name",
    "autoCodePrefix": "INC",
    "fields": [
      {
        "name": "code",
        "label": "Kode Term",
        "type": "text",
        "required": false,
        "autoNumber": true
      },
      {
        "name": "name",
        "label": "Nama Term",
        "type": "text",
        "required": true
      },
      {
        "name": "description",
        "label": "Keterangan",
        "type": "textarea"
      }
    ]
  },
  "cost_centers": {
    "key": "cost_centers",
    "label": "Cost Center",
    "codeField": "code",
    "nameField": "name",
    "autoCodePrefix": "CC",
    "fields": [
      {
        "name": "code",
        "label": "Kode Cost Center",
        "type": "text",
        "required": false,
        "autoNumber": true
      },
      {
        "name": "name",
        "label": "Nama Cost Center",
        "type": "text",
        "required": true
      },
      {
        "name": "department_id",
        "label": "Departemen",
        "type": "relation",
        "relationEntity": "departments",
        "relationLabel": "name"
      },
      {
        "name": "budget_amount",
        "label": "Budget",
        "type": "currency",
        "defaultValue": 0,
        "min": 0
      }
    ]
  },
  "accounts": {
    "key": "accounts",
    "label": "Chart of Accounts",
    "codeField": "code",
    "nameField": "name",
    "autoCodePrefix": "COA",
    "fields": [
      {
        "name": "code",
        "label": "Kode Akun",
        "type": "text",
        "required": false,
        "autoNumber": true
      },
      {
        "name": "name",
        "label": "Nama Akun",
        "type": "text",
        "required": true
      },
      {
        "name": "account_type",
        "label": "Tipe Akun",
        "type": "select",
        "options": [
          "asset",
          "liability",
          "equity",
          "revenue",
          "expense"
        ],
        "required": true
      },
      {
        "name": "normal_balance",
        "label": "Saldo Normal",
        "type": "select",
        "options": [
          "debit",
          "credit"
        ],
        "required": true
      },
      {
        "name": "parent_id",
        "label": "Akun Induk",
        "type": "relation",
        "relationEntity": "accounts",
        "relationLabel": "name"
      },
      {
        "name": "is_reconcilable",
        "label": "Dapat Direkonsiliasi",
        "type": "boolean",
        "defaultValue": 0
      }
    ]
  }
};

export const DEMO_ERP_META = {
  "modules": [
    {
      "id": "dashboard",
      "label": "Dashboard"
    },
    {
      "id": "master-data",
      "label": "Material & Master"
    },
    {
      "id": "crm-sales",
      "label": "CRM & Sales"
    },
    {
      "id": "procurement",
      "label": "Purchase"
    },
    {
      "id": "operations",
      "label": "Inventory & Tools"
    },
    {
      "id": "logistics",
      "label": "Surat Jalan & Fleet"
    },
    {
      "id": "projects",
      "label": "Projects"
    },
    {
      "id": "finance",
      "label": "Accounting"
    },
    {
      "id": "reports",
      "label": "Reports & Builder"
    },
    {
      "id": "contacts",
      "label": "Contacts"
    },
    {
      "id": "administration",
      "label": "Users & RBAC"
    },
    {
      "id": "settings",
      "label": "Settings"
    }
  ],
  "master_tabs": [
    {
      "id": "products",
      "label": "Material"
    },
    {
      "id": "customers",
      "label": "Customer"
    },
    {
      "id": "vendors",
      "label": "Vendor"
    },
    {
      "id": "projects",
      "label": "Proyek"
    },
    {
      "id": "warehouses",
      "label": "Gudang"
    },
    {
      "id": "tools",
      "label": "Tools"
    },
    {
      "id": "consumables",
      "label": "Consumables"
    },
    {
      "id": "vehicles",
      "label": "Kendaraan"
    },
    {
      "id": "drivers",
      "label": "Driver"
    },
    {
      "id": "accounts",
      "label": "Akun COA"
    },
    {
      "id": "taxes",
      "label": "Pajak"
    },
    {
      "id": "uoms",
      "label": "Satuan / UOM"
    },
    {
      "id": "product_categories",
      "label": "Kategori Material"
    }
  ],
  "dropdowns": [
    {
      "key": "material_types",
      "label": "Tipe Material",
      "entity": "products",
      "field": "product_type",
      "defaults": [
        "material",
        "goods",
        "service"
      ]
    },
    {
      "key": "uom_categories",
      "label": "Kategori Unit / UOM",
      "entity": "uoms",
      "field": "category",
      "defaults": [
        "Unit",
        "Berat",
        "Panjang",
        "Volume",
        "Luas",
        "Waktu",
        "Set"
      ]
    },
    {
      "key": "vendor_categories",
      "label": "Kategori Vendor",
      "entity": "vendors",
      "field": "category",
      "defaults": [
        "Supplier",
        "Kontraktor",
        "Fabricator",
        "Jasa",
        "Rental"
      ]
    },
    {
      "key": "customer_classifications",
      "label": "Klasifikasi Customer",
      "entity": "customers",
      "field": "classification",
      "defaults": [
        "VIP",
        "Enterprise",
        "Regular",
        "Government"
      ]
    },
    {
      "key": "warehouse_types",
      "label": "Tipe Gudang",
      "entity": "warehouses",
      "field": "warehouse_type",
      "defaults": [
        "Main",
        "Workshop",
        "Project",
        "Site",
        "Temporary",
        "Quarantine"
      ]
    },
    {
      "key": "ownership_statuses",
      "label": "Status Kepemilikan",
      "entity": "vehicles",
      "field": "ownership_status",
      "defaults": [
        "Owned",
        "Leased",
        "Rented"
      ]
    },
    {
      "key": "condition_statuses",
      "label": "Status Kondisi",
      "entity": "vehicles",
      "field": "condition_status",
      "defaults": [
        "Good",
        "Maintenance",
        "Damaged"
      ]
    }
  ],
  "profiles": {
    "manufacturing": {
      "label": "Manufaktur / Produksi Barang",
      "description": "Semua modul aktif: Material, Purchase, Sales, Inventory, Workshop, Logistik, Proyek, Akuntansi, dan Laporan.",
      "modules": {
        "dashboard": true,
        "master-data": true,
        "crm-sales": true,
        "procurement": true,
        "operations": true,
        "logistics": true,
        "projects": true,
        "finance": true,
        "reports": true,
        "contacts": true,
        "administration": true,
        "settings": true
      },
      "master_tabs": {
        "products": true,
        "customers": true,
        "vendors": true,
        "projects": true,
        "warehouses": true,
        "tools": true,
        "consumables": true,
        "vehicles": true,
        "drivers": true,
        "accounts": true,
        "taxes": true,
        "uoms": true,
        "product_categories": true
      }
    },
    "workshop": {
      "label": "Workshop / Menerima Pekerjaan",
      "description": "Fokus pada pekerjaan bengkel/proyek: Material, Purchase, Inventory & Tools, Surat Jalan & Fleet, Projects, Accounting, dan Laporan.",
      "modules": {
        "dashboard": true,
        "master-data": true,
        "crm-sales": false,
        "procurement": true,
        "operations": true,
        "logistics": true,
        "projects": true,
        "finance": true,
        "reports": true,
        "contacts": true,
        "administration": true,
        "settings": true
      },
      "master_tabs": {
        "products": true,
        "customers": true,
        "vendors": true,
        "projects": true,
        "warehouses": true,
        "tools": true,
        "consumables": true,
        "vehicles": true,
        "drivers": true,
        "accounts": true,
        "taxes": true,
        "uoms": true,
        "product_categories": true
      }
    },
    "service": {
      "label": "Jasa / Layanan",
      "description": "Fokus pada layanan & klien: CRM & Sales, Projects, Contacts, Accounting, dan Laporan. Gudang/Tools/Fleet disembunyikan.",
      "modules": {
        "dashboard": true,
        "master-data": true,
        "crm-sales": true,
        "procurement": false,
        "operations": false,
        "logistics": false,
        "projects": true,
        "finance": true,
        "reports": true,
        "contacts": true,
        "administration": true,
        "settings": true
      },
      "master_tabs": {
        "products": true,
        "customers": true,
        "vendors": false,
        "projects": true,
        "warehouses": false,
        "tools": false,
        "consumables": false,
        "vehicles": false,
        "drivers": false,
        "accounts": true,
        "taxes": true,
        "uoms": true,
        "product_categories": false
      }
    },
    "custom": {
      "label": "Kustom (Atur Sendiri)",
      "description": "Bebas menampilkan atau menyembunyikan modul dan tab Master Data satu per satu sesuai kebutuhan perusahaan.",
      "modules": null,
      "master_tabs": null
    }
  }
};

export const DEMO_DEFAULT_ERP_CONFIG = {
  business_profile: 'manufacturing',
  show_material_price: false,
  modules: {
    dashboard: true, 'master-data': true, 'crm-sales': true, procurement: true,
    operations: true, logistics: true, projects: true, finance: true,
    reports: true, contacts: true, administration: true, settings: true
  },
  master_tabs: {
    products: true, customers: true, vendors: true, projects: true,
    warehouses: true, tools: true, consumables: true, vehicles: true,
    drivers: true, accounts: true, taxes: true, uoms: true, product_categories: true
  },
  dropdown_options: Object.fromEntries(
    [["material_types",["material","goods","service"]],["uom_categories",["Unit","Berat","Panjang","Volume","Luas","Waktu","Set"]],["vendor_categories",["Supplier","Kontraktor","Fabricator","Jasa","Rental"]],["customer_classifications",["VIP","Enterprise","Regular","Government"]],["warehouse_types",["Main","Workshop","Project","Site","Temporary","Quarantine"]],["ownership_statuses",["Owned","Leased","Rented"]],["condition_statuses",["Good","Maintenance","Damaged"]]]
  )
};
