# KoraMart — Django + MySQL Backend & Vercel Deployment Guide

## 1. Local Setup (Django + MySQL)

1. Create a virtual environment and install dependencies:
   ```bash
   python -m venv venv
   source venv/bin/activate   # Windows: venv\Scripts\activate
   pip install -r requirements.txt
   ```
2. Start MySQL and import `schema.sql`:
   ```bash
   mysql -u root -p < schema.sql
   ```
3. Initialize a Django project and place `models.py`, `serializers.py`, `views.py`, `urls.py`, and `admin.py` inside a `store` app:
   ```bash
   django-admin startproject koramart .
   python manage.py startapp store
   ```
4. Configure MySQL in `koramart/settings.py`:
   ```python
   import os
   DATABASES = {
       "default": {
           "ENGINE": "django.db.backends.mysql",
           "NAME": os.environ.get("MYSQL_DATABASE", "koramart_db"),
           "USER": os.environ.get("MYSQL_USER", "root"),
           "PASSWORD": os.environ.get("MYSQL_PASSWORD", ""),
           "HOST": os.environ.get("MYSQL_HOST", "127.0.0.1"),
           "PORT": os.environ.get("MYSQL_PORT", "3306"),
       }
   }
   ```
5. Enable `rest_framework`, `corsheaders`, and `store` in `INSTALLED_APPS`, include `store.urls` in `koramart/urls.py`, then run:
   ```bash
   python manage.py makemigrations
   python manage.py migrate
   python manage.py createsuperuser
   python manage.py runserver
   ```

## 2. Deploying Frontend to Vercel

1. Push the project repository to GitHub.
2. Open [vercel.com](https://vercel.com), click **Add New Project**, and import your repository.
3. Vercel automatically detects `vercel.json` (`framework: vite`, `buildCommand: npm run build`, `outputDirectory: dist`).
4. Add environment variable `VITE_API_BASE_URL` pointing to your deployed backend URL (for example, Render or Railway hosting the Django + MySQL API).
5. Click **Deploy**.
