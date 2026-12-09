"""Branches LOV and 4-level hierarchical navigation menu for AI_VAT."""

BRANCHES: list[dict[str, str]] = [
    {"code": "HEAD_OFFICE", "label": "Head Office - Corporate VAT Unit"},
    {"code": "DHAKA_MAIN", "label": "Dhaka Main Branch"},
    {"code": "CHATTOGRAM", "label": "Chattogram Commercial Branch"},
    {"code": "GAZIPUR_FACTORY", "label": "Gazipur Manufacturing Unit"},
    {"code": "SYLHET", "label": "Sylhet Regional Branch"},
    {"code": "RAJSHAHI", "label": "Rajshahi Regional Branch"},
    {"code": "KHULNA", "label": "Khulna Regional Branch"},
]

BRANCH_LABELS: dict[str, str] = {b["code"]: b["label"] for b in BRANCHES}

NAV_MENU: list[dict] = [
    {
        "id": "sec-access",
        "title": "Security and Access control",
        "level": 1,
        "icon": "shield",
        "children": [
            {
                "id": "sec-form",
                "title": "Form",
                "level": 2,
                "children": [
                    {
                        "id": "sec-form-setup",
                        "title": "Setup",
                        "level": 3,
                        "children": [
                            {"id": "sec-create-group", "title": "Create/Modify Group", "level": 4, "href": "/security/user-groups"},
                            {"id": "sec-master-list", "title": "Master List: Forms and Reports", "level": 4},
                            {"id": "sec-branch-user", "title": "Branch wise user", "level": 4},
                            {"id": "sec-alert-entry", "title": "Alert Entry", "level": 4},
                            {"id": "sec-ip-mapping", "title": "User Access IP Mapping", "level": 4},
                            {"id": "sec-emp-user-setup", "title": "Employee User Setup", "level": 4},
                            {"id": "sec-basic-1", "title": "Basic Setup (1)", "level": 4, "href": "/security/basic-setup-1"},
                            {"id": "sec-basic-2", "title": "Basic Setup (2)", "level": 4},
                            {"id": "sec-fiscal-year", "title": "Fiscal Year", "level": 4},
                        ],
                    },
                    {
                        "id": "sec-form-transactions",
                        "title": "Transactions",
                        "level": 3,
                        "children": [
                            {"id": "sec-group-priv-fixup", "title": "Group Privilege Fixup", "level": 4},
                            {"id": "sec-priv-dist", "title": "Privilege Distribution", "level": 4},
                        ],
                    },
                    {
                        "id": "sec-form-tools",
                        "title": "Tools",
                        "level": 3,
                        "children": [
                            {"id": "sec-control", "title": "Security Control", "level": 4},
                            {"id": "sec-sys-user-setup", "title": "System User Setup", "level": 4},
                            {"id": "sec-change-password", "title": "Change Password", "level": 4},
                        ],
                    },
                ],
            },
        ],
    },
    {
        "id": "vat-mgmt",
        "title": "VAT Management",
        "level": 1,
        "icon": "receipt",
        "children": [
            {
                "id": "vat-form",
                "title": "Form",
                "level": 2,
                "children": [
                    {
                        "id": "vat-form-setup",
                        "title": "Setup",
                        "level": 3,
                        "children": [
                            {"id": "vat-company-setup", "title": "Company Setup", "level": 4, "href": "/vat/company-setup"},
                            {"id": "vat-currency-setup", "title": "Currency Setup", "level": 4, "href": "/vat/currency-setup"},
                            {"id": "vat-items-setup", "title": "Items Setup [Raw Materials/Product/Packing Material]", "level": 4, "href": "/vat/item-setup"},
                            {"id": "vat-item-info", "title": "Item Information", "level": 4},
                            {"id": "vat-raw-pack-alloc", "title": "Raw / Packing Materials Allocation", "level": 4},
                            {"id": "vat-supplier-setup", "title": "Supplier Setup", "level": 4},
                            {"id": "vat-customer-info", "title": "Customer Information", "level": 4},
                            {"id": "vat-bank-setup", "title": "Bank Setup New", "level": 4},
                            {"id": "vat-vehicle", "title": "Vehicle", "level": 4},
                            {"id": "vat-misc-exp", "title": "Miscellaneous expenses Setup", "level": 4},
                            {"id": "vat-costing-calc", "title": "Costing Calculation", "level": 4},
                            {"id": "vat-opening-bal", "title": "Opening Balance(Raw and Packing)", "level": 4},
                            {"id": "vat-batch-del-upd", "title": "Batch Delete And Update", "level": 4},
                            {"id": "vat-blister-setup", "title": "Blister Setup", "level": 4},
                            {"id": "vat-raw-pack-other-cost", "title": "Raw/Packing Other Cost", "level": 4},
                        ],
                    },
                    {
                        "id": "vat-form-transaction",
                        "title": "Transaction",
                        "level": 3,
                        "children": [
                            {"id": "vat-item-rcv-prod", "title": "Item Receive (From Production) New", "level": 4},
                            {"id": "vat-item-rcv-store", "title": "Item Receive (From Store)", "level": 4},
                            {"id": "vat-purchase-rcv", "title": "Purchase Receive", "level": 4},
                            {"id": "vat-purchase-ret", "title": "Purchase Return (Mushak-6.8 Debit Note)", "level": 4},
                            {"id": "vat-io-coeff", "title": "Input-Output Coefficient (Mushak 4.3)", "level": 4},
                            {"id": "vat-sales-ret", "title": "Sales Return (Mushak-6.7 Credit Note)", "level": 4},
                            {"id": "vat-batch-setup", "title": "Batch Setup", "level": 4},
                            {"id": "vat-raw-pack-cons", "title": "Raw And Packing Materials Consumption", "level": 4},
                            {"id": "vat-fg-transfer-1", "title": "Finished Goods Transfer (Mushak-6.5)", "level": 4},
                            {"id": "vat-source-vat", "title": "Source Vat (Mushak-6.6)", "level": 4},
                            {"id": "vat-misc-adj", "title": "Miscellaneous Adjustment", "level": 4},
                            {"id": "vat-fg-transferred-info", "title": "Finish Goods Transferred Info", "level": 4},
                            {"id": "vat-rough-price-decl", "title": "Rough Price Declaration", "level": 4},
                            {"id": "vat-stock-audit", "title": "Stock Audit", "level": 4},
                            {"id": "vat-mushak-64", "title": "Mushak 6.4", "level": 4},
                            {"id": "vat-treasury-challan", "title": "Treasury Challan New", "level": 4},
                            {"id": "vat-contractual-prod", "title": "Contractual Production (Mushak-6.3)", "level": 4},
                            {"id": "vat-contractual-ret", "title": "Contractual Return", "level": 4},
                            {"id": "vat-refund-old-adj", "title": "Refund/Old Amount Adjustment", "level": 4},
                            {"id": "vat-source-vat-new", "title": "Source Vat New (Mushak-6.6)", "level": 4},
                            {"id": "vat-others-adj", "title": "Others Adjustment", "level": 4},
                            {"id": "vat-raw-pack-43", "title": "Raw & Pack (4.3)", "level": 4},
                            {"id": "vat-sales-challan-new", "title": "Sales Challan New (Mushak-6.3)", "level": 4},
                            {"id": "vat-io-coeff-hist", "title": "Input-Output Coefficient History (Mushak 4.3)", "level": 4},
                            {"id": "vat-sample-prod-plan", "title": "Sample Production Plan", "level": 4},
                            {"id": "vat-bill-of-entry", "title": "Bill of Entry (Export)", "level": 4},
                        ],
                    },
                    {
                        "id": "vat-form-sample",
                        "title": "Sample",
                        "level": 3,
                        "children": [
                            {"id": "vat-sample-costing", "title": "Costing Calculation (Sample)", "level": 4},
                            {"id": "vat-sample-io-coeff", "title": "Input-Output Coefficient Sample (Mushak 4.3)", "level": 4},
                            {"id": "vat-sample-raw-pack", "title": "Raw & Packing Materials Consumptions (Sample)", "level": 4},
                        ],
                    },
                    {
                        "id": "vat-form-tools",
                        "title": "Tools",
                        "level": 3,
                        "children": [
                            {"id": "vat-upload-data", "title": "Upload Data", "level": 4},
                            {"id": "vat-refund-adj-new", "title": "Refund Amount Adjustment New", "level": 4},
                        ],
                    },
                ],
            },
            {"id": "vat-reports-general", "title": "Reports (General)", "level": 2},
            {"id": "vat-reports-rebate", "title": "Reports (Vat And Rebate)", "level": 2},
            {"id": "vat-reports-central", "title": "Reports (Central)", "level": 2},
        ],
    },
    {
        "id": "mis-report",
        "title": "MIS Report",
        "level": 1,
        "icon": "chart",
        "children": [
            {
                "id": "mis-reports",
                "title": "Reports",
                "level": 2,
                "children": [
                    {"id": "mis-transaction-audit", "title": "Transaction Audit", "level": 3},
                ],
            },
        ],
    },
]
