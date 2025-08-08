#!/usr/bin/env python3
"""
Opik Configuration Helper for LurnIQ

This script helps you configure Opik observability for your LurnIQ chatbot.
"""

import os
import sys
from pathlib import Path


def main():
    """Main configuration function."""
    print("🔍 LurnIQ Opik Configuration Helper")
    print("=" * 50)
    
    # Check if Opik is installed
    try:
        import opik
        print("✅ Opik is installed")
    except ImportError:
        print("❌ Opik is not installed")
        print("   Run: uv add opik")
        return False
    
    # Check current configuration
    env_file = Path(".env")
    current_config = {}
    
    if env_file.exists():
        print("📄 Found existing .env file")
        with open(env_file) as f:
            for line in f:
                if "=" in line and not line.startswith("#"):
                    key, value = line.strip().split("=", 1)
                    current_config[key] = value
    
    # Configuration options
    config_options = {
        "OPIK_API_KEY": "Your Opik API key (get from comet.com)",
        "OPIK_URL": "Opik server URL (leave empty for default)",
        "OPIK_WORKSPACE": "Your workspace name (leave empty for default)",
        "OPIK_PROJECT_NAME": "Project name for tracking (default: lurniq-chatbot)",
        "ENABLE_OPIK": "Enable Opik tracking (true/false)"
    }
    
    print("\n📝 Current Opik Configuration:")
    for key, description in config_options.items():
        current = current_config.get(key, "Not set")
        print(f"   {key}: {current}")
    
    print("\n🛠️ Configuration Options:")
    print("\n1. Run automatic configuration (recommended)")
    print("2. Manual configuration")
    print("3. View current status")
    print("4. Test Opik connection")
    print("5. Exit")
    
    choice = input("\nSelect an option (1-5): ").strip()
    
    if choice == "1":
        run_automatic_config()
    elif choice == "2":
        run_manual_config(current_config, config_options)
    elif choice == "3":
        show_current_status()
    elif choice == "4":
        test_opik_connection()
    elif choice == "5":
        print("👋 Goodbye!")
        return True
    else:
        print("❌ Invalid option")
        return False
    
    return True


def run_automatic_config():
    """Run Opik's automatic configuration."""
    print("\n🤖 Running automatic Opik configuration...")
    print("This will prompt you for Opik credentials and set up the connection.")
    
    try:
        import subprocess
        result = subprocess.run(["opik", "configure"], check=True)
        if result.returncode == 0:
            print("✅ Opik configured successfully!")
            print("🧪 Run 'uv run python examples/opik_demo.py' to test the integration")
        else:
            print("❌ Configuration failed")
    except subprocess.CalledProcessError as e:
        print(f"❌ Configuration failed: {e}")
    except FileNotFoundError:
        print("❌ 'opik' command not found. Make sure Opik is installed.")


def run_manual_config(current_config, config_options):
    """Run manual configuration by updating .env file."""
    print("\n✏️ Manual Configuration")
    print("Enter values for Opik configuration (press Enter to keep current value):")
    
    new_config = current_config.copy()
    
    for key, description in config_options.items():
        current = current_config.get(key, "")
        prompt = f"{key} ({description})"
        if current:
            prompt += f" [current: {current}]"
        prompt += ": "
        
        value = input(prompt).strip()
        if value:
            new_config[key] = value
        elif key not in new_config:
            # Set defaults
            if key == "OPIK_PROJECT_NAME":
                new_config[key] = "lurniq-chatbot"
            elif key == "ENABLE_OPIK":
                new_config[key] = "true"
    
    # Update .env file
    env_file = Path(".env")
    if env_file.exists():
        # Read existing file
        with open(env_file, "r") as f:
            lines = f.readlines()
    else:
        lines = []
    
    # Update or add Opik configuration
    updated_lines = []
    updated_keys = set()
    
    for line in lines:
        if "=" in line and not line.startswith("#"):
            key = line.split("=", 1)[0]
            if key in config_options:
                if key in new_config:
                    updated_lines.append(f"{key}={new_config[key]}\n")
                    updated_keys.add(key)
                continue
        updated_lines.append(line)
    
    # Add new keys
    for key, value in new_config.items():
        if key in config_options and key not in updated_keys:
            updated_lines.append(f"{key}={value}\n")
    
    # Write back to file
    with open(env_file, "w") as f:
        f.writelines(updated_lines)
    
    print("✅ Configuration saved to .env file")


def show_current_status():
    """Show current Opik status."""
    print("\n📊 Current Opik Status")
    
    # Test import
    try:
        import opik
        print("✅ Opik is installed")
    except ImportError:
        print("❌ Opik is not installed")
        return
    
    # Test initialization
    import asyncio
    from lurniq.services.opik_service import opik_service
    
    async def test_init():
        result = await opik_service.initialize()
        print(f"✅ Opik initialization: {result}")
        print(f"✅ Opik enabled: {opik_service.is_enabled}")
        
        health = await opik_service.health_check()
        print(f"✅ Health check: {health}")
    
    try:
        asyncio.run(test_init())
    except Exception as e:
        print(f"❌ Error testing Opik: {e}")


def test_opik_connection():
    """Test Opik connection."""
    print("\n🧪 Testing Opik Connection")
    
    try:
        import subprocess
        result = subprocess.run(["opik", "healthcheck"], capture_output=True, text=True)
        
        if result.returncode == 0:
            print("✅ Opik connection test successful!")
            print(result.stdout)
        else:
            print("❌ Opik connection test failed!")
            print(result.stderr)
            
    except FileNotFoundError:
        print("❌ 'opik' command not found. Make sure Opik is installed.")
    except Exception as e:
        print(f"❌ Error testing connection: {e}")


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\n👋 Configuration cancelled")
    except Exception as e:
        print(f"❌ Error: {e}")
        sys.exit(1)
