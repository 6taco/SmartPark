# ParkingControl - 智能停车管理系统 🚗

**ParkingControl** 是一个综合性的停车场管理系统，旨在优化车辆进出管理、车位管理以及通过可配置费率实现自动计费。

本项目已完全 **Docker化**，可通过一条命令部署整个环境（数据库、后端和前端），确保在任何机器上无需复杂的手动配置即可运行。

---

## 📋 目录

- [主要功能](#-主要功能)
- [技术栈](#-技术栈)
- [环境要求](#-环境要求)
- [Docker快速部署（推荐）](#-docker快速部署推荐)
- [开发环境（混合模式）](#-开发环境混合模式)
- [项目架构](#-项目架构)
- [登录凭证](#-登录凭证)

---

## 🚀 主要功能

* **车位管理：** 实时查看车位状态（空闲、占用、预约）。
* **工单管理：** 生成带唯一编码的入场工单，自动计算费用。
* **费率系统：** 按车辆类型（轿车、SUV、摩托车等）动态配置费率。
* **用户管理：** 基于角色的认证系统（管理员、主管、操作员）。
* **安全性：** 通过MySQL存储过程直接处理SHA256加密。
* **报表统计：** 占用率和历史收入仪表盘。

---

## 🛠 技术栈

* **前端：** React + Vite, Tailwind CSS, Shadcn/ui
* **后端：** Node.js + Express
* **数据库：** MySQL 8.0（使用存储过程处理事务逻辑）
* **基础设施：** Docker & Docker Compose

---

## 📋 环境要求

运行本项目只需安装：

* [Docker Desktop](https://www.docker.com/products/docker-desktop/)（Windows/Mac）或 Docker Engine + Compose（Linux）
* [Git](https://git-scm.com/)（用于克隆仓库）

---

## 🐳 Docker快速部署（推荐）

按以下步骤操作，2分钟内即可启动完整项目：

1. **克隆仓库：**
   ```bash
   git clone <仓库地址>
   cd ParkingControl
   ```

2. **启动服务：**
   ```bash
   docker-compose up -d --build
   ```

3. **完成！通过浏览器访问：**
   * **前端：** [http://localhost:3000](http://localhost:3000)
   * **后端API：** [http://localhost:8800](http://localhost:8800)

*注意：数据库在首次启动时会自动初始化表结构、函数和测试数据。*

---

## 💻 开发环境（混合模式）

如果你是开发者，想要使用 **热重载** 即时修改代码，推荐以下流程：

1. **保持Docker运行**（仅数据库和API）：
   ```bash
   docker-compose up -d db backend
   ```

2. **本地运行前端：**
   ```bash
   cd frontend
   cp .env.example .env  # 或手动复制文件
   npm install
   npm run dev
   ```
   *本地访问：[http://localhost:5173](http://localhost:5173)*

> **安全提示：** 真实的 `.env` 文件已被Git忽略。如果你克隆项目进行手动开发，请根据各文件夹中的 `.env.example` 创建自己的 `.env` 文件。使用 **Docker** 则无需此步骤，因为变量已在 `docker-compose.yml` 中预配置。

---

## 🏗 项目架构

系统采用 **API优先** 架构，将逻辑委托给数据库：

1. **前端：** 管理用户体验并调用API。
2. **后端：** 负责编排和安全的中间件。
3. **数据库：** 通过 **存储过程** 执行核心业务逻辑（时间计算、车位验证等）的中央数据仓库。

---

## 🔑 登录凭证

系统预置了一个管理员账户：
* **用户名：** `admin`
* **密码：** `admin`

---
⭐ *专为现代停车场高效管理而设计。*
